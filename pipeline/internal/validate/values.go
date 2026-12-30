package validate

import (
	"context"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"path/filepath"
	"strings"

	"prolang/internal/content"
	"prolang/internal/gotool"
)

const valueMark = "\x01value "

// valuePrint is a file added next to the program's own, so that a line of a
// file that does not import fmt can be printed too.
const valuePrint = `package main

import "fmt"

func valuePrint(i int, v any) { fmt.Printf("\n\x01value %d %#v\n", i, v) }
`

// checkValues runs the program with a print next to every line that has values
// and requires each to be what the problem says. A name the line declares or
// assigns is read after the line, anything else before it.
func checkValues(ctx context.Context, env Env, p *content.Problem) []Finding {
	if len(p.Values) == 0 {
		return nil
	}
	dir := map[string]string{"card": "example", "quiz": "code"}[p.Type]
	if _, ok := env.lang().(goLang); !ok || dir == "" {
		return schema(p, "values: only a Go card or quiz can have them")
	}
	files, err := gotool.ReadDir(filepath.Join(p.Dir, dir), ".go")
	if err != nil || len(files) == 0 {
		return nil // the type's own checks report it
	}
	names := sortedKeys(files)
	fset := token.NewFileSet()
	parsed, lines := map[string]*ast.File{}, map[string][]string{}
	before, after := map[string]map[int]string{}, map[string]map[int]string{}
	for _, name := range names {
		if parsed[name], err = parser.ParseFile(fset, name, files[name], 0); err != nil {
			return nil // as above
		}
		lines[name] = strings.Split(string(files[name]), "\n")
		before[name], after[name] = map[int]string{}, map[int]string{}
	}
	var fs []Finding
	seen := map[string]bool{}
	for i, v := range p.Values {
		name := v.File
		if name == "" {
			name = names[0]
		}
		key := fmt.Sprintf("%s:%d %s", name, v.Line, v.Expr)
		switch {
		case parsed[name] == nil:
			fs = append(fs, schema(p, "values[%d]: no file %q in %s/", i, name, dir)...)
		case v.Line < 1 || v.Line > lineCount(files[name]):
			fs = append(fs, Finding{p.ID, "E_LINES_RANGE", fmt.Sprintf("values[%d]: line %d outside 1..%d of %s/%s", i, v.Line, lineCount(files[name]), dir, name)})
		case v.Expr == "" || !strings.Contains(lines[name][v.Line-1], v.Expr):
			fs = append(fs, schema(p, "values[%d]: line %d does not have %q", i, v.Line, v.Expr)...)
		case seen[key]:
			fs = append(fs, schema(p, "values[%d]: line %d already has the value of %q", i, v.Line, v.Expr)...)
		default:
			stmt := fmt.Sprintf("valuePrint(%d, %s)\n", i, v.Expr)
			if assigns(fset, parsed[name], v.Line, v.Expr) {
				after[name][v.Line] += stmt
			} else {
				before[name][v.Line] += stmt
			}
		}
		seen[key] = true
	}
	if len(fs) > 0 {
		return fs
	}
	src := map[string][]byte{"zz_value_print.go": []byte(valuePrint)}
	for _, name := range names {
		var b strings.Builder
		for i, line := range lines[name] {
			b.WriteString(before[name][i+1] + line + "\n" + after[name][i+1])
		}
		src[name] = []byte(b.String())
	}
	out, f := runMain(ctx, env, p, dir, src)
	if f != nil {
		f.Message = "values: the program does not run with a print next to the lines: " + f.Message
		return []Finding{*f}
	}
	got := make([][]string, len(p.Values))
	for _, line := range strings.Split(out, "\n") {
		if rest, ok := strings.CutPrefix(line, valueMark); ok {
			var i int
			if _, err := fmt.Sscanf(rest, "%d", &i); err == nil && i < len(got) {
				got[i] = append(got[i], strings.TrimPrefix(rest, fmt.Sprintf("%d ", i)))
			}
		}
	}
	for i, v := range p.Values {
		switch {
		case len(got[i]) != 1:
			fs = append(fs, schema(p, "values[%d]: line %d runs %d times, must be once", i, v.Line, len(got[i]))...)
		case got[i][0] != v.Value:
			fs = append(fs, Finding{p.ID, "E_OUTPUT_MISMATCH", fmt.Sprintf("values[%d]: %s on line %d is %s, not %s", i, v.Expr, v.Line, got[i][0], v.Value)})
		}
	}
	return fs
}

// assigns reports whether the line declares or assigns the name.
func assigns(fset *token.FileSet, file *ast.File, line int, name string) bool {
	found := false
	check := func(e ast.Expr) {
		if id, ok := e.(*ast.Ident); ok && id.Name == name && fset.Position(id.Pos()).Line == line {
			found = true
		}
	}
	ast.Inspect(file, func(n ast.Node) bool {
		switch n := n.(type) {
		case *ast.AssignStmt:
			for _, e := range n.Lhs {
				check(e)
			}
		case *ast.ValueSpec:
			for _, id := range n.Names {
				check(id)
			}
		}
		return true
	})
	return found
}

package validate

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"prolang/internal/content"
)

// valued is card.basic.001 with other code and the values of its lines.
func valued(t *testing.T, src, out string, values ...content.Value) *content.Problem {
	t.Helper()
	p := fixture(t, "card.basic.001")
	p.Dir = t.TempDir()
	if err := os.Mkdir(filepath.Join(p.Dir, "example"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(p.Dir, "example", "main.go"), []byte(src), 0o644); err != nil {
		t.Fatal(err)
	}
	p.Card.ExpectedOutput = out
	p.Values = values
	return p
}

const agesSrc = "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tage := 20\n\tage = age + 1\n\tfmt.Println(age, \"a\"+\"b\", 9.5)\n}\n"

func TestValuesOK(t *testing.T) {
	expectCodes(t, valued(t, agesSrc, "21 ab 9.5\n",
		content.Value{Line: 6, Expr: "age", Value: "20"},
		content.Value{Line: 7, Expr: "age", Value: "21"},
		content.Value{Line: 7, Expr: "age + 1", Value: "21"},
		content.Value{Line: 8, Expr: `"a"+"b"`, Value: `"ab"`},
		content.Value{Line: 8, Expr: "9.5", Value: "9.5"}))
}

func TestValuesWrong(t *testing.T) {
	r := expectCodes(t, valued(t, agesSrc, "21 ab 9.5\n", content.Value{Line: 7, Expr: "age", Value: "20"}), "E_OUTPUT_MISMATCH")
	if !strings.Contains(r.Findings[0].Message, "is 21, not 20") {
		t.Errorf("message = %s", r.Findings[0].Message)
	}
}

func TestValuesNotOnTheLine(t *testing.T) {
	expectCodes(t, valued(t, agesSrc, "21 ab 9.5\n",
		content.Value{Line: 6, Expr: "price", Value: "1"},
		content.Value{Line: 40, Expr: "age", Value: "1"}), "E_SCHEMA", "E_LINES_RANGE")
}

func TestValuesOnALineThatRepeats(t *testing.T) {
	src := "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tfor i := range 2 {\n\t\tfmt.Println(i)\n\t}\n}\n"
	expectCodes(t, valued(t, src, "0\n1\n", content.Value{Line: 7, Expr: "i", Value: "0"}), "E_SCHEMA")
}

func TestValuesInTwoFiles(t *testing.T) {
	p := valued(t, "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tfmt.Println(double(4))\n}\n", "8\n",
		content.Value{File: "math.go", Line: 4, Expr: "n * 2", Value: "8"},
		content.Value{Line: 6, Expr: "double(4)", Value: "8"})
	if err := os.WriteFile(filepath.Join(p.Dir, "example", "math.go"), []byte("package main\n\nfunc double(n int) int {\n\treturn n * 2\n}\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	// main.go's value calls double once more, so the line in math.go runs twice.
	if r := expectCodes(t, p, "E_SCHEMA"); !strings.Contains(r.Findings[0].Message, "runs 2 times") {
		t.Errorf("message = %s", r.Findings[0].Message)
	}
	p.Values = p.Values[:1]
	expectCodes(t, p)
	p.Values = []content.Value{{File: "other.go", Line: 1, Expr: "x", Value: "1"}}
	expectCodes(t, p, "E_SCHEMA")
}

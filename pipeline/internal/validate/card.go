package validate

import (
	"context"
	"fmt"
	"strings"

	"prolang/internal/content"
)

// validateCard: example/ passes the common checks and prints ExpectedOutput,
// which is also the answer of a card that asks for the output first.
func validateCard(ctx context.Context, env Env, p *content.Problem) []Finding {
	files, fs := checkDir(ctx, env, p, dirCheck{name: "example", imports: true, learner: true})
	if files == nil {
		return fs
	}
	c := p.Card
	switch {
	case c.Does != nil || c.Question != nil:
		answer := -1
		if c.Answer != nil {
			answer = *c.Answer
		}
		if c.Choices != nil {
			fs = append(fs, schema(p, "card has both choices and does")...)
		}
		fs = append(fs, checkDoes(p, c.Question, c.Does, answer)...)
	case c.Choices == nil && c.Answer == nil:
	case c.Answer == nil:
		fs = append(fs, schema(p, "card has choices but no answer")...)
	default:
		cs, _ := checkChoices(p, c.Choices, *c.Answer)
		fs = append(fs, cs...)
		if len(cs) == 0 && c.Choices[*c.Answer] != trimOutput(c.ExpectedOutput) {
			fs = append(fs, schema(p, "answer choice %d is %q, not expectedOutput", *c.Answer, c.Choices[*c.Answer])...)
		}
	}
	if len(c.Tries) > 0 && c.Answer != nil {
		fs = append(fs, schema(p, "card has both an answer to pick and tries")...)
	}
	if rejected(fs) {
		return fs
	}
	out, f := runShown(ctx, env, p, "example", files)
	if f != nil {
		return append(fs, *f)
	}
	if out != p.Card.ExpectedOutput {
		fs = append(fs, Finding{p.ID, "E_OUTPUT_MISMATCH",
			fmt.Sprintf("example/: actual output %q, expected %q", out, p.Card.ExpectedOutput)})
	}
	return append(fs, checkTries(ctx, env, p, files)...)
}

// checkTries does what a card asks the learner to do and requires it to turn out
// as the card needs: an edit that is meant to break the program breaks it.
func checkTries(ctx context.Context, env Env, p *content.Problem, files map[string][]byte) []Finding {
	tries := p.Card.Tries
	if len(tries) == 0 {
		return nil
	}
	if len(files) != 1 {
		return schema(p, "tries need example/ to be one file, got %d", len(files))
	}
	name := sortedKeys(files)[0]
	lines := strings.Split(string(files[name]), "\n")
	var fs []Finding
	broken := false
	for i, t := range tries {
		if edits := t.Do == "text" || t.Do == "delete" || t.Do == "replace"; edits != (t.Line != 0) || (t.Do == "replace") != (t.With != "") {
			fs = append(fs, schema(p, "tries[%d]: line goes with text, delete and replace, with only with replace", i)...)
			continue
		}
		if n := lineCount(files[name]); t.Line < 0 || t.Line > n {
			fs = append(fs, Finding{p.ID, "E_LINES_RANGE", fmt.Sprintf("tries[%d]: line %d outside 1..%d of example/%s", i, t.Line, n, name)})
			continue
		}
		switch t.Do {
		case "run":
		case "text":
			if !strings.Contains(lines[t.Line-1], `"`) {
				fs = append(fs, schema(p, "tries[%d]: line %d has no text in quotes to change", i, t.Line)...)
			}
		case "restore":
			if !broken {
				fs = append(fs, schema(p, "tries[%d]: restore comes after an edit that breaks the code", i)...)
			}
		case "delete", "replace":
			edited := append([]string{}, lines...)
			edited[t.Line-1] = t.With
			res, f := toolIn(ctx, env, p, "example", map[string][]byte{name: []byte(strings.Join(edited, "\n"))}, opRun)
			if f != nil {
				fs = append(fs, *f)
			} else if res.ExitCode == 0 {
				fs = append(fs, schema(p, "tries[%d]: the program still runs after the edit of line %d", i, t.Line)...)
			}
			broken = true
		default:
			fs = append(fs, schema(p, "tries[%d]: do %q not one of run|text|delete|replace|restore", i, t.Do)...)
		}
	}
	return fs
}

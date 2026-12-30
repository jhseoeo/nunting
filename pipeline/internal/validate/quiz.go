package validate

import (
	"context"
	"fmt"
	"strings"

	"prolang/internal/content"
)

// validateQuiz: choices are 2..6, non-empty, stored without a final newline
// and distinct; Answer is in range; and code/ prints Choices[Answer] once the
// output's final newline(s) are trimmed (inner newlines must match exactly).
// A quiz with Does asks what the code is for: 3..4 distinct choices, and code/
// prints ExpectedOutput.
func validateQuiz(ctx context.Context, env Env, p *content.Problem) []Finding {
	files, fs := checkDir(ctx, env, p, dirCheck{name: "code", imports: true, learner: true})
	if files == nil {
		return fs
	}
	q := p.Quiz
	if q.Does != nil || q.ExpectedOutput != "" {
		return validateDoes(ctx, env, p, files, fs)
	}
	cs, seen := checkChoices(p, q.Choices, q.Answer)
	fs = append(fs, cs...)
	if rejected(fs) {
		return fs
	}
	out, f := runMain(ctx, env, p, "code", files)
	if f != nil {
		return append(fs, *f)
	}
	if got := trimOutput(out); got != q.Choices[q.Answer] {
		msg := fmt.Sprintf("code/: actual output %q, but answer choice %d is %q", got, q.Answer, q.Choices[q.Answer])
		if j, ok := seen[got]; ok {
			msg += fmt.Sprintf(" (output matches choice %d)", j)
		}
		fs = append(fs, Finding{p.ID, "E_OUTPUT_MISMATCH", msg})
	}
	return fs
}

// validateDoes adds to fs, the findings about code/ so far. A rejected code/ is
// never run.
func validateDoes(ctx context.Context, env Env, p *content.Problem, files map[string][]byte, fs []Finding) []Finding {
	q := p.Quiz
	if q.Choices != nil {
		fs = append(fs, schema(p, "quiz has both choices and does")...)
	}
	if n := len(q.Does); n < 3 || n > 4 {
		fs = append(fs, schema(p, "quiz has %d does choices, want 3..4", n)...)
	}
	seen := map[string]int{}
	for i, c := range q.Does {
		if j, dup := seen[c.Ko]; dup {
			fs = append(fs, schema(p, "does choices %d and %d are identical: %q", j, i, c.Ko)...)
		}
		seen[c.Ko] = i
	}
	if q.Answer < 0 || q.Answer >= len(q.Does) {
		fs = append(fs, schema(p, "answer index %d out of range for %d choices", q.Answer, len(q.Does))...)
	}
	if rejected(fs) {
		return fs
	}
	out, f := runMain(ctx, env, p, "code", files)
	if f != nil {
		return append(fs, *f)
	}
	if out != q.ExpectedOutput {
		fs = append(fs, Finding{p.ID, "E_OUTPUT_MISMATCH", fmt.Sprintf("code/: actual output %q, expected %q", out, q.ExpectedOutput)})
	}
	return fs
}

// checkChoices checks the choices of an output question. seen maps each choice to
// its index.
func checkChoices(p *content.Problem, choices []string, answer int) (fs []Finding, seen map[string]int) {
	if n := len(choices); n < 2 || n > 6 {
		fs = append(fs, schema(p, "%s has %d choices, want 2..6", p.Type, n)...)
	}
	seen = map[string]int{}
	for i, c := range choices {
		switch {
		case c == "":
			fs = append(fs, schema(p, "choice %d is empty", i)...)
		case strings.HasSuffix(c, "\n"):
			fs = append(fs, schema(p, "choice %d ends in a newline; store choices without the final newline", i)...)
		}
		key := trimOutput(c)
		if j, dup := seen[key]; dup {
			fs = append(fs, schema(p, "choices %d and %d are identical: %q", j, i, key)...)
		}
		seen[key] = i
	}
	if answer < 0 || answer >= len(choices) {
		fs = append(fs, schema(p, "answer index %d out of range for %d choices", answer, len(choices))...)
	}
	return fs, seen
}

// trimOutput drops trailing newlines: quiz choices are compared and shown
// without the program's final newline.
func trimOutput(s string) string { return strings.TrimRight(s, "\n") }

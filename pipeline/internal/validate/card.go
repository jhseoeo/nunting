package validate

import (
	"context"
	"fmt"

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
	if rejected(fs) {
		return fs
	}
	out, f := runMain(ctx, env, p, "example", files)
	if f != nil {
		return append(fs, *f)
	}
	if out != p.Card.ExpectedOutput {
		fs = append(fs, Finding{p.ID, "E_OUTPUT_MISMATCH",
			fmt.Sprintf("example/: actual output %q, expected %q", out, p.Card.ExpectedOutput)})
	}
	return fs
}

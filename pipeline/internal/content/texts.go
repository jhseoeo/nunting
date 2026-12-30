package content

import "fmt"

// NamedText is a Text of a problem or catalog entry together with the stable
// key that names it in messages and translation requests.
type NamedText struct {
	Key  string
	Text *Text // points into the owner, so callers can fill it in
}

// ProblemTexts lists every Text of p. Keys are field paths such as "prompt",
// "quiz.explanation", "card.intro", "write.explanation", "review.issues[0].instruction", "brief.conditions[0].text".
func ProblemTexts(p *Problem) []NamedText {
	out := []NamedText{{"prompt", &p.Prompt}}
	for i := range p.Hints {
		out = append(out, NamedText{fmt.Sprintf("hints[%d].text", i), &p.Hints[i].Text})
	}
	out = append(out, foldTexts("", p.Folds)...)
	if p.Card != nil {
		if p.Card.Intro != nil {
			out = append(out, NamedText{"card.intro", p.Card.Intro})
		}
		if p.Card.Question != nil {
			out = append(out, NamedText{"card.question", p.Card.Question})
		}
		for i := range p.Card.Does {
			out = append(out, NamedText{fmt.Sprintf("card.does[%d]", i), &p.Card.Does[i]})
		}
	}
	if p.Quiz != nil {
		if p.Quiz.Question != nil {
			out = append(out, NamedText{"quiz.question", p.Quiz.Question})
		}
		for i := range p.Quiz.Does {
			out = append(out, NamedText{fmt.Sprintf("quiz.does[%d]", i), &p.Quiz.Does[i]})
		}
		out = append(out, NamedText{"quiz.explanation", &p.Quiz.Explanation})
	}
	if p.Write != nil {
		out = append(out, NamedText{"write.explanation", &p.Write.Explanation})
	}
	if p.Review != nil {
		r := p.Review
		out = append(out, NamedText{"review.request", &r.Request})
		for i := range r.Summary.Choices {
			out = append(out, NamedText{fmt.Sprintf("review.summary.choices[%d]", i), &r.Summary.Choices[i]})
		}
		out = append(out, NamedText{"review.summary.explanation", &r.Summary.Explanation})
		for i := range r.Issues {
			out = append(out,
				NamedText{fmt.Sprintf("review.issues[%d].explanation", i), &r.Issues[i].Explanation},
				NamedText{fmt.Sprintf("review.issues[%d].instruction", i), &r.Issues[i].Instruction})
			if n := r.Issues[i].Name; n != nil {
				out = append(out, NamedText{fmt.Sprintf("review.issues[%d].name", i), n})
			}
			if s := r.Issues[i].Shown; s != nil {
				out = append(out, NamedText{fmt.Sprintf("review.issues[%d].shown", i), s})
			}
			if note := r.Issues[i].GradingNote; note != nil {
				out = append(out, NamedText{fmt.Sprintf("review.issues[%d].gradingNote", i), note})
			}
			if tr := r.Issues[i].Trace; tr != nil {
				out = append(out, NamedText{fmt.Sprintf("review.issues[%d].trace", i), tr})
			}
			out = append(out, foldTexts(fmt.Sprintf("review.issues[%d].", i), r.Issues[i].Folds)...)
			if ex := r.Issues[i].Example; ex != nil {
				for k := range ex.Steps {
					out = append(out, NamedText{fmt.Sprintf("review.issues[%d].example.steps[%d].does", i, k), &ex.Steps[k].Does})
				}
			}
		}
		for i := range r.Clean {
			out = append(out, NamedText{fmt.Sprintf("review.clean[%d].explanation", i), &r.Clean[i].Explanation})
			out = append(out, foldTexts(fmt.Sprintf("review.clean[%d].", i), r.Clean[i].Folds)...)
		}
	}
	if p.Brief != nil {
		out = append(out, NamedText{"brief.request", &p.Brief.Request})
		for i := range p.Brief.Conditions {
			out = append(out,
				NamedText{fmt.Sprintf("brief.conditions[%d].text", i), &p.Brief.Conditions[i].Text},
				NamedText{fmt.Sprintf("brief.conditions[%d].explanation", i), &p.Brief.Conditions[i].Explanation})
			if s := p.Brief.Conditions[i].Shown; s != nil {
				out = append(out, NamedText{fmt.Sprintf("brief.conditions[%d].shown", i), s})
			}
			if note := p.Brief.Conditions[i].GradingNote; note != nil {
				out = append(out, NamedText{fmt.Sprintf("brief.conditions[%d].gradingNote", i), note})
			}
			out = append(out, foldTexts(fmt.Sprintf("brief.conditions[%d].", i), p.Brief.Conditions[i].Folds)...)
		}
	}
	return out
}

func foldTexts(at string, folds []Fold) []NamedText {
	var out []NamedText
	for i := range folds {
		out = append(out,
			NamedText{fmt.Sprintf("%sfolds[%d].ask", at, i), &folds[i].Ask},
			NamedText{fmt.Sprintf("%sfolds[%d].answer", at, i), &folds[i].Answer})
	}
	return out
}

// CatalogTexts lists the translatable Texts of the catalog files: concept
// names, pitfall names and summaries, unit titles, outline titles and names. Keys use ids, e.g.
// "concepts[maps].name", "pitfalls[nil-map-write].summary", "units[basics].title".
func CatalogTexts(c *Catalog) []NamedText {
	var out []NamedText
	for i := range c.Concepts {
		x := &c.Concepts[i]
		out = append(out, NamedText{fmt.Sprintf("concepts[%s].name", x.ID), &x.Name})
	}
	for i := range c.Pitfalls {
		x := &c.Pitfalls[i]
		out = append(out,
			NamedText{fmt.Sprintf("pitfalls[%s].name", x.ID), &x.Name},
			NamedText{fmt.Sprintf("pitfalls[%s].summary", x.ID), &x.Summary})
	}
	for i := range c.Curriculum.Units {
		x := &c.Curriculum.Units[i]
		out = append(out, NamedText{fmt.Sprintf("units[%s].title", x.ID), &x.Title})
	}
	for i := range c.Curriculum.Outline {
		s := &c.Curriculum.Outline[i]
		out = append(out, NamedText{fmt.Sprintf("outline[%d].title", i), &s.Title})
		for j, l := range s.Lessons {
			if l.Soon != nil {
				out = append(out, NamedText{fmt.Sprintf("outline[%d].lessons[%d].soon", i, j), l.Soon})
			}
		}
	}
	return out
}

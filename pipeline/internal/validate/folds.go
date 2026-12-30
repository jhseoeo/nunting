package validate

import (
	"fmt"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"prolang/internal/content"
	"prolang/internal/gotool"
)

// maxFolds is how many questions may wait in one place of the screen. A longer
// list is a sign that something the learner needs has been folded away.
const maxFolds = 2

// lineLink is a link of a text to a line of the code: [6번 줄](#L6),
// [6~9번 줄](#L6-L9) or, with several files, [fee.go 5번 줄](#fee.go:L5).
var lineLink = regexp.MustCompile(`\]\(#([^)]*)\)`)
var lineAt = regexp.MustCompile(`^(?:([^:]+):)?L(\d+)(?:-L(\d+))?$`)

// checkFolds checks the folded questions of a problem: each has a question that
// reads like one and an answer, its links go to lines that are there, and one that
// waits for the learner's answer is in a problem whose screen has one to wait for.
func checkFolds(env Env, p *content.Problem) []Finding {
	dir := map[string]string{"card": "example", "quiz": "code", "write": "starter", "review": "code", "brief": "code"}[p.Type]
	files, _ := gotool.ReadDir(filepath.Join(p.Dir, dir), env.lang().ext()) // the type's own checks report a missing directory
	var fs []Finding
	check := func(at string, folds []content.Fold, after bool) {
		counts := map[bool]int{}
		for i, f := range folds {
			where := fmt.Sprintf("%sfolds[%d]", at, i)
			counts[f.After]++
			for _, t := range []struct{ name, ko string }{{"ask", f.Ask.Ko}, {"answer", f.Answer.Ko}} {
				if strings.TrimSpace(t.ko) == "" {
					fs = append(fs, schema(p, "%s.%s is empty", where, t.name)...)
				}
			}
			if ask := strings.TrimSpace(f.Ask.Ko); ask != "" && !strings.HasSuffix(ask, "?") {
				fs = append(fs, schema(p, "%s.ask: %q is not a question", where, ask)...)
			}
			if f.After && !after {
				fs = append(fs, schema(p, "%s: after needs an answer on the same screen: a card with choices, does or tries, a quiz or a write; in a review or a brief put it in the issue, the clean note or the condition", where)...)
			}
			for _, text := range []string{f.Answer.Ko, f.Answer.En} {
				for _, m := range lineLink.FindAllStringSubmatch(text, -1) {
					if msg := badLine(files, m[1]); msg != "" {
						fs = append(fs, Finding{p.ID, "E_LINES_RANGE", fmt.Sprintf("%s.answer: link #%s: %s", where, m[1], msg)})
					}
				}
			}
		}
		for _, n := range counts {
			if n > maxFolds {
				fs = append(fs, schema(p, "%sfolds: %d questions in one place, want at most %d", at, n, maxFolds)...)
			}
		}
	}
	answered := p.Type == "quiz" || p.Type == "write" || p.Card != nil && (p.Card.Answer != nil || len(p.Card.Tries) > 0)
	check("", p.Folds, answered)
	if p.Review != nil {
		for i, is := range p.Review.Issues {
			check(fmt.Sprintf("issues[%d].", i), is.Folds, false)
		}
		for i, n := range p.Review.Clean {
			check(fmt.Sprintf("clean[%d].", i), n.Folds, false)
		}
	}
	if p.Brief != nil {
		for i, c := range p.Brief.Conditions {
			check(fmt.Sprintf("conditions[%d].", i), c.Folds, false)
		}
	}
	return fs
}

// badLine says what is wrong with a link to a line of files, or "".
func badLine(files map[string][]byte, link string) string {
	m := lineAt.FindStringSubmatch(link)
	if m == nil {
		return "not a line"
	}
	name := m[1]
	if name == "" {
		if len(files) != 1 {
			return "with several files a link names the file"
		}
		name = sortedKeys(files)[0]
	} else if len(files) == 1 {
		return "with one file a link names no file"
	}
	src, ok := files[name]
	if !ok {
		return "no such file"
	}
	from, _ := strconv.Atoi(m[2])
	to := from
	if m[3] != "" {
		to, _ = strconv.Atoi(m[3])
	}
	if n := lineCount(src); from < 1 || to < from || to > n {
		return fmt.Sprintf("outside 1..%d of %s", n, name)
	}
	return ""
}

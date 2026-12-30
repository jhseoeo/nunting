package validate

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"prolang/internal/content"
)

func fold(ask, answer string, after bool) content.Fold {
	return content.Fold{Ask: content.Text{Ko: ask}, Answer: content.Text{Ko: answer}, After: after}
}

func TestFoldsOK(t *testing.T) {
	p := fixture(t, "card.basic.001")
	p.Folds = []content.Fold{fold("왜 필요한가요?", "[1번 줄](#L1)과 [1~2번 줄](#L1-L2)을 보세요.", false)}
	expectCodes(t, p)
}

func TestFoldsWrong(t *testing.T) {
	for name, c := range map[string]struct {
		folds []content.Fold
		sub   string
		want  string
	}{
		"no question":             {[]content.Fold{fold(" ", "답", false)}, "folds[0].ask is empty", "E_SCHEMA"},
		"no answer":               {[]content.Fold{fold("왜요?", "", false)}, "folds[0].answer is empty", "E_SCHEMA"},
		"a title":                 {[]content.Fold{fold("더 알아보기", "답", false)}, "is not a question", "E_SCHEMA"},
		"line past end":           {[]content.Fold{fold("왜요?", "[90번 줄](#L90)", false)}, "link #L90: outside", "E_LINES_RANGE"},
		"line backwards":          {[]content.Fold{fold("왜요?", "[줄](#L3-L2)", false)}, "link #L3-L2", "E_LINES_RANGE"},
		"names the file":          {[]content.Fold{fold("왜요?", "[줄](#main.go:L1)", false)}, "names no file", "E_LINES_RANGE"},
		"not a line":              {[]content.Fold{fold("왜요?", "[줄](#here)", false)}, "not a line", "E_LINES_RANGE"},
		"nothing to answer first": {[]content.Fold{fold("왜요?", "답", true)}, "after needs an answer", "E_SCHEMA"},
		"a pile":                  {[]content.Fold{fold("왜요?", "답", false), fold("언제요?", "답", false), fold("어디서요?", "답", false)}, "3 questions in one place", "E_SCHEMA"},
	} {
		t.Run(name, func(t *testing.T) {
			p := fixture(t, "card.basic.001")
			p.Folds = c.folds
			r := expectCodes(t, p, c.want)
			if !strings.Contains(r.Findings[0].Message, c.sub) {
				t.Errorf("message %q should contain %q", r.Findings[0].Message, c.sub)
			}
		})
	}
}

// With several files a link has to say which one.
func TestFoldsManyFiles(t *testing.T) {
	p := tested(t, 2)
	p.Folds = []content.Fold{fold("왜요?", "[add_test.go 5번 줄](#add_test.go:L5)", false)}
	expectCodes(t, p)
	p.Folds = []content.Fold{fold("왜요?", "[5번 줄](#L5)", false)}
	expectCodes(t, p, "E_LINES_RANGE")
	p.Folds = []content.Fold{fold("왜요?", "[5번 줄](#sub.go:L5)", false)}
	expectCodes(t, p, "E_LINES_RANGE")
}

// tested is a card whose example is a function and its test, which wants 1+1 to be want.
func tested(t *testing.T, want int) *content.Problem {
	t.Helper()
	p := fixture(t, "card.basic.001")
	p.Dir = t.TempDir()
	verdict, detail := "PASS", ""
	if want != 2 {
		verdict, detail = "FAIL", "    add_test.go:7: got 2\n"
	}
	for name, src := range map[string]string{
		"add.go":      "package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}\n",
		"add_test.go": "package main\n\nimport \"testing\"\n\nfunc TestAdd(t *testing.T) {\n\tif got := Add(1, 1); got != " + string(rune('0'+want)) + " {\n\t\tt.Errorf(\"got %d\", got)\n\t}\n}\n",
	} {
		path := filepath.Join(p.Dir, "example", name)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(src), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	p.Card.ExpectedOutput = "=== RUN   TestAdd\n" + detail + "--- " + verdict + ": TestAdd (0.00s)\n" + verdict + "\n"
	return p
}

// A card with a test runs the test. A failing one is something to read too.
func TestCardRunsTests(t *testing.T) {
	expectCodes(t, tested(t, 2))
	expectCodes(t, tested(t, 3))
	p := tested(t, 2)
	p.Card.ExpectedOutput = "PASS\n"
	expectCodes(t, p, "E_OUTPUT_MISMATCH")
}

// A card can ask a question of its own about the code, with answers in words.
func TestCardAsksInWords(t *testing.T) {
	answer := 1
	p := tested(t, 2)
	p.Card.Question = &content.Text{Ko: "무엇을 넣나요?"}
	p.Card.Does = []content.Text{{Ko: "가"}, {Ko: "나"}, {Ko: "다"}}
	p.Card.Answer = &answer
	p.Folds = []content.Fold{fold("왜요?", "답", true)}
	expectCodes(t, p)
	p.Card.Does = p.Card.Does[:2]
	expectCodes(t, p, "E_SCHEMA") // two answers are too few
}

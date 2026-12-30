// Package content defines the on-disk content format (JSON + .go files),
// and loads, cross-checks and saves it.
package content

import "encoding/json"

type Text struct {
	Ko string `json:"ko"`
	En string `json:"en,omitempty"`
}

type Concept struct {
	ID   string `json:"id"`
	Name Text   `json:"name"`
}

type Pitfall struct {
	ID         string   `json:"id"` // kebab-case, e.g. "goroutine-leak"
	Name       Text     `json:"name"`
	Summary    Text     `json:"summary"`
	Concepts   []string `json:"concepts"`   // related concept ids
	Difficulty int      `json:"difficulty"` // 1..3
	Kind       string   `json:"kind"`       // "structure" | "idiom"
}

type Round struct {
	ID         string   `json:"id"`
	Concepts   []string `json:"concepts"`
	Card       string   `json:"card"`                // card problem id
	MoreCards  []string `json:"moreCards,omitempty"` // card problem ids shown right after Card; all cards are one step of progress
	Practice   []string `json:"practice"`            // quiz/write/review problem ids
	Assessment []string `json:"assessment"`          // quiz/write/review/brief problem ids
	Optional   []string `json:"optional,omitempty"`  // write problem ids, offered after the round is done
}

type Unit struct {
	ID     string  `json:"id"`
	Title  Text    `json:"title"`
	Rounds []Round `json:"rounds"`
}

// Curriculum: Units own the rounds, and saved progress and page addresses are
// made of a unit id and a round id. Outline is the order learners see; without
// it that is the order of Units. Reordering changes only Outline.
type Curriculum struct {
	Units   []Unit           `json:"units"`
	Outline []OutlineSection `json:"outline,omitempty"`
}

type OutlineSection struct {
	Title   Text            `json:"title"`
	Lessons []OutlineLesson `json:"lessons"`
}

// OutlineLesson is a round, by id, or the name of a lesson not written yet.
type OutlineLesson struct {
	Round string `json:"round,omitempty"`
	Soon  *Text  `json:"soon,omitempty"`
}

type Provenance struct {
	Model string `json:"model"`
	At    string `json:"at"` // RFC 3339
}

type Problem struct {
	ID        string          `json:"id"`
	Type      string          `json:"type"`               // "card" | "quiz" | "write" | "review" | "brief"
	Status    string          `json:"status"`             // "candidate" | "approved"
	Revision  int             `json:"revision,omitempty"` // 2, 3, ... after the code or the issues changed under the same id
	Concepts  []string        `json:"concepts"`
	Pitfalls  []string        `json:"pitfalls"` // for review: the pitfall set of issues; for brief: of conditions
	Prereqs   []string        `json:"prereqs"`  // prerequisite concept ids
	Prompt    Text            `json:"prompt"`   // passage or card body (Markdown)
	Hints     []Hint          `json:"hints,omitempty"`
	Values    []Value         `json:"values,omitempty"`
	Folds     []Fold          `json:"folds,omitempty"`
	Figure    json.RawMessage `json:"figure,omitempty"` // drawn by the web app; its zod schema checks it
	Generated *Provenance     `json:"generated,omitempty"`
	Card      *CardSpec       `json:"card,omitempty"`
	Quiz      *QuizSpec       `json:"quiz,omitempty"`
	Write     *WriteSpec      `json:"write,omitempty"`
	Review    *ReviewSpec     `json:"review,omitempty"`
	Brief     *BriefSpec      `json:"brief,omitempty"`
	Dir       string          `json:"-"` // filled on load
}

// Hint explains the syntax of one line, for a learner who asks. File is the
// first file of the code the learner reads when empty.
type Hint struct {
	File string `json:"file,omitempty"`
	Line int    `json:"line"`
	Text Text   `json:"text"`
}

// Fold is a question a learner may have, shown as one line that opens to its
// answer when pressed. After keeps it off the screen until the learner has
// answered, because the question or its answer gives the solution away. The folds
// of an Issue, a CleanNote or a Condition come with their explanation, which is
// always after the answer.
type Fold struct {
	Ask    Text `json:"ask"`
	Answer Text `json:"answer"` // Markdown, with links to lines as in Prompt
	After  bool `json:"after,omitempty"`
}

// Value is what an expression on one line of the code was when the line ran,
// shown under the line once the learner has run the code or picked an answer.
// Expr is written as it is on the line and Value as %#v prints it.
type Value struct {
	File  string `json:"file,omitempty"` // the first file when empty
	Line  int    `json:"line"`
	Expr  string `json:"expr"`
	Value string `json:"value"`
}

// CardSpec: running example/main.go must print ExpectedOutput exactly,
// final newline included. If example/ holds a test file, its tests are run instead
// and ExpectedOutput is their report (see QuizSpec). With Choices the learner predicts the output first and
// Prompt is shown after the pick; Choices and Answer follow the rules of QuizSpec.
// Does and Question ask something else about the code, also as in QuizSpec.
// With Tries the learner runs and edits the code, and Prompt is shown after the
// first try, or after the error of a try that breaks the program. A card has one of Choices, Does and Tries.
type CardSpec struct {
	Intro          *Text    `json:"intro,omitempty"` // shown before the output is picked or the code is run
	ExpectedOutput string   `json:"expectedOutput"`
	Question       *Text    `json:"question,omitempty"`
	Does           []Text   `json:"does,omitempty"`
	Choices        []string `json:"choices,omitempty"`
	Answer         *int     `json:"answer,omitempty"`
	Tries          []Try    `json:"tries,omitempty"`
}

// Try is one thing to do with the code of a card. Do is
//   - "run": run it as it is
//   - "text": change the text in the quotes on Line and run it
//   - "delete": delete Line, which must break the program
//   - "replace": change Line to With, which must break the program
//   - "restore": go back to the first code and run it, after one that broke it
type Try struct {
	Do   string `json:"do"`
	Line int    `json:"line,omitempty"`
	With string `json:"with,omitempty"`
}

// QuizSpec asks one of two things about code/main.go. With Choices, what it
// prints: running it must print Choices[Answer], compared after trimming the
// output's final newline(s). With Does, what the code is for: running it must
// print ExpectedOutput exactly, final newline included, and only a person can
// tell whether Does[Answer] is the right choice. Question replaces "what does this
// code do?" above Does, to ask for example what none of the tests check.
//
// If code/ holds a test file, running it runs the tests, and what is printed is
// their report: for Go what go test -v prints up to the last PASS or FAIL, for the
// other languages a line "PASS name" or "FAIL name" per test and the output of
// those that failed (reportOf in packages/runner).
type QuizSpec struct {
	Question       *Text    `json:"question,omitempty"`
	Choices        []string `json:"choices,omitempty"` // 2..6, all different, non-empty, no final newline
	Does           []Text   `json:"does,omitempty"`    // 3..4, all different
	ExpectedOutput string   `json:"expectedOutput,omitempty"`
	Answer         int      `json:"answer"`
	Explanation    Text     `json:"explanation"`
}

// WriteSpec: starter/ (what the learner gets), solution/, tests/ (hidden tests),
// wrong/<n>/ (common wrong answers, at least one).
type WriteSpec struct {
	Mode        string `json:"mode"` // "blank" | "function"
	Explanation Text   `json:"explanation"`
}

// ReviewSpec: code/ holds AI-written code for Request; fixed/ the corrected
// code. The tests the AI wrote are in tests/, next to the code, or in code/ when
// they are part of what the learner reads and judges. Summary asks what the code does; Issues are what the learner must
// judge (and, for mismatches, instruct the AI about). A review has either
// Issues or Clean: Clean means the code is fine as it is, there is no fixed/,
// and the notes say why lines that look wrong are right for this request.
//
// Change marks a review of a change across files: before/ holds the files the
// AI was given and code/ the same files after its change. The learner picks
// which files to read. Its id is review.change.<nnn>, which names no lesson, and
// it is only used as a later review.
type ReviewSpec struct {
	Change  bool        `json:"change,omitempty"`
	Request Text        `json:"request"` // what the learner asked the AI for
	Summary SummarySpec `json:"summary"`
	Issues  []Issue     `json:"issues"` // at least one "mismatch", or empty with Clean
	Clean   []CleanNote `json:"clean,omitempty"`
}

// CleanNote explains why Lines of a clean review can stay.
type CleanNote struct {
	File        string `json:"file"`
	Lines       [2]int `json:"lines"`
	Explanation Text   `json:"explanation"`
	Folds       []Fold `json:"folds,omitempty"`
}

// SummarySpec: a multiple-choice question on what the AI's code does.
type SummarySpec struct {
	Choices     []Text `json:"choices"` // 3..4
	Answer      int    `json:"answer"`
	Explanation Text   `json:"explanation"`
}

// Issue: Kind "mismatch" is code that does not do what was asked (needs
// HiddenTests that expose it); "practice" is code that works but is not
// idiomatic Go (no HiddenTests).
//
// GradingNote says which half fixes are still wrong. Only the grading model
// reads it, appended to Explanation as further paragraphs; learners never see it.
//
// Shown replaces Explanation on the learner's screen; the grading model still
// reads Explanation.
//
// Pitfall is empty when the code just does something other than what was asked,
// with no structure of the language behind it. Name then says what differs, and
// takes the place of the pitfall's name once the answer is open.
//
// Trace is a situation to follow through the code, shown to a learner whose
// wrong instruction got feedback that told the answer and so was withheld. It
// asks what happens and does not say it.
type Issue struct {
	Kind        string          `json:"kind"`              // "mismatch" | "practice"
	Pitfall     string          `json:"pitfall,omitempty"` // or Name, exactly one
	Name        *Text           `json:"name,omitempty"`
	File        string          `json:"file"`                // file name inside code/
	Lines       [2]int          `json:"lines"`               // [start, end], 1-based, inclusive
	AlsoLines   []AlsoLine      `json:"alsoLines,omitempty"` // lines outside Lines where the right instruction also fits
	Explanation Text            `json:"explanation"`
	Shown       *Text           `json:"shown,omitempty"`
	Figure      json.RawMessage `json:"figure,omitempty"`
	GradingNote *Text           `json:"gradingNote,omitempty"`
	Instruction Text            `json:"instruction"` // what a good instruction to the AI must contain (grading rubric)
	Example     *Example        `json:"example,omitempty"`
	Trace       *Text           `json:"trace,omitempty"`
	Folds       []Fold          `json:"folds,omitempty"`
	HiddenTests []string        `json:"hiddenTests,omitempty"`
}

// Example is one situation in which code/ goes wrong because of this issue, for
// a learner who answered and missed it. It is told step by step: what happens
// (Does) and the line code/ then prints (Out). File in examples/ is a test that
// does the steps and prints "> " and the output of each. The browser runs it.
type Example struct {
	File  string        `json:"file"`
	Steps []ExampleStep `json:"steps"`
}

type ExampleStep struct {
	Does Text   `json:"does"`
	Out  string `json:"out"`
}

// AlsoLine: a mark on Line is graded like a mark on the issue's own Lines. File
// is the issue's own file when empty. Why is a note for authors on what one
// would write there; learners never see it.
type AlsoLine struct {
	File string `json:"file,omitempty"`
	Line int    `json:"line"`
	Why  string `json:"why"`
}

// BriefSpec: the learner writes a request to the AI; Conditions are what a
// good request must state (1..5).
type BriefSpec struct {
	Request    Text        `json:"request"`
	Conditions []Condition `json:"conditions"`
}

// Condition: Shown and GradingNote work as in Issue.
type Condition struct {
	Pitfall     string `json:"pitfall"`
	Text        Text   `json:"text"`
	Explanation Text   `json:"explanation"`
	Shown       *Text  `json:"shown,omitempty"`
	GradingNote *Text  `json:"gradingNote,omitempty"`
	Folds       []Fold `json:"folds,omitempty"`
}

// Catalog is a whole language directory (e.g. content/go) in memory.
type Catalog struct {
	Concepts   []Concept
	Pitfalls   []Pitfall
	Curriculum Curriculum
	Problems   []*Problem
}

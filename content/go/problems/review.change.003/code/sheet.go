package main

import "slices"

// Sheet is the list of scenes sent to the crew in the morning.
type Sheet struct {
	scenes []Scene
}

func newSheet(p Plan) Sheet {
	return Sheet{scenes: slices.Clone(p.scenes)}
}

func (s Sheet) lines() []string {
	return lines(s.scenes)
}

func lines(scenes []Scene) []string {
	var out []string
	for _, s := range scenes {
		out = append(out, s.line())
	}
	return out
}

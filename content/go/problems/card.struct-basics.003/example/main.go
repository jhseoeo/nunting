package main

import "fmt"

type Track struct {
	Title   string
	Seconds int
}

func (t Track) Length() string {
	return fmt.Sprintf("%d:%02d", t.Seconds/60, t.Seconds%60)
}

func main() {
	intro := Track{Title: "Intro", Seconds: 95}
	night := Track{Title: "Night Drive", Seconds: 245}
	fmt.Println(intro.Title, intro.Length())
	fmt.Println(night.Title, night.Length())
}

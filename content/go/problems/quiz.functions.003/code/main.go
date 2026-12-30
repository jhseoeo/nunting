package main

import "fmt"

func splitSeconds(total int) (int, int) {
	return total / 60, total % 60
}

func trackLabel(title string, length int) string {
	m, s := splitSeconds(length)
	return fmt.Sprintf("%s (%d:%02d)", title, m, s)
}

func main() {
	fmt.Println(trackLabel("Intro", 95))
	fmt.Println(trackLabel("Night Drive", 245))
}

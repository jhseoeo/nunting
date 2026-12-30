package main

import "fmt"

// connect succeeds on the fourth attempt.
func connect(attempt int) bool {
	return attempt == 4
}

func main() {
	attempt := 1
	wait := 1
	for {
		fmt.Println("attempt", attempt)
		if connect(attempt) {
			break
		}
		fmt.Println("wait", wait)
		attempt++
		wait *= 2
	}
	fmt.Println("connected")
}

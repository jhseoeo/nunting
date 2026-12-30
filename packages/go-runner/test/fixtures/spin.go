package main

import (
	"fmt"
	"os"
	"strings"
)

func deeper(n int) int {
	if n%4096 == 0 {
		return 0 // a fresh goroutine starts over, so the stack never fills up
	}
	return deeper(n+1) + deeper(n+1)
}

func recovering(f func()) {
	defer func() { recover() }()
	f()
}

// Each case never finishes by itself.
func main() {
	fmt.Println("start")
	switch os.Args[1] {
	case "loop":
		n := 0
		for {
			n++
		}
	case "recover":
		for {
			recovering(func() {
				for {
				}
			})
		}
	case "channel":
		a, b := make(chan int), make(chan int)
		go func() {
			for v := range a {
				b <- v
			}
		}()
		for {
			a <- 1
			<-b
		}
	case "recursion":
		deeper(1)
	case "library":
		for {
			strings.Repeat("ab", 1000)
		}
	}
}

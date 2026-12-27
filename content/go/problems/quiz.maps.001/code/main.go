package main

import "fmt"

func main() {
	stock := map[string]int{"apple": 3, "pear": 0}
	for _, name := range []string{"apple", "pear", "grape"} {
		if stock[name] == 0 {
			fmt.Println(name)
		}
	}
}

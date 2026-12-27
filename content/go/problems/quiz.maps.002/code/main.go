package main

import "fmt"

func main() {
	stock := map[string]int{"apple": 3, "pear": 0}

	pear, ok := stock["pear"]
	fmt.Println(pear, ok)

	grape, ok := stock["grape"]
	fmt.Println(grape, ok)
}

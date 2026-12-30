package main

import (
	"fmt"
	"strconv"
)

func findPrice(name string) (int, error) {
	menu := map[string]int{"latte": 4500, "tea": 4000}
	price, ok := menu[name]
	if !ok {
		return 0, fmt.Errorf("not on the menu: %s", name)
	}
	return price, nil
}

func orderTotal(name, count string) (int, error) {
	price, err := findPrice(name)
	if err != nil {
		return 0, err
	}
	n, err := strconv.Atoi(count)
	if err != nil {
		return 0, fmt.Errorf("bad count: %s", count)
	}
	return price * n, nil
}

func main() {
	fmt.Println(orderTotal("latte", "2"))
	fmt.Println(orderTotal("mocha", "two"))
}

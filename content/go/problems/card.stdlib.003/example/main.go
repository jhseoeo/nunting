package main

import (
	"fmt"
	"sort"
)

type App struct {
	Name string
	MB   int
}

func main() {
	apps := []App{{"chat", 310}, {"maps", 95}, {"photos", 820}}
	sort.Slice(apps, func(i, j int) bool {
		return apps[i].MB > apps[j].MB
	})
	for _, a := range apps {
		fmt.Println(a.Name, a.MB)
	}
}

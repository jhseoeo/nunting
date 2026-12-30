package main

import (
	"fmt"
	"strings"
)

func imageFiles(names []string) []string {
	var images []string
	for _, name := range names {
		if strings.HasSuffix(name, ".png") || strings.HasSuffix(name, ".jpg") {
			images = append(images, name)
		}
	}
	return images
}

func main() {
	files := []string{"cat.png", "notes.txt", "trip.jpg", "cat.mov"}
	fmt.Println(imageFiles(files))
}

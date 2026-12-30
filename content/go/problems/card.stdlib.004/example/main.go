package main

import (
	"encoding/json"
	"fmt"
)

type Weather struct {
	City string  `json:"city"`
	Temp float64 `json:"temp_c"`
	Rain float64 `json:"rain_mm"`
}

func main() {
	data := []byte(`{"city": "Seoul", "temp_c": 21.5, "wind": 3}`)
	var w Weather
	if err := json.Unmarshal(data, &w); err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(w.City, w.Temp, w.Rain)
}

package main

// Plan is the scenes left to shoot, in order.
type Plan struct {
	scenes []Scene
}

func (p *Plan) add(s Scene) {
	p.scenes = append(p.scenes, s)
}

// next takes the first scene off the plan.
func (p *Plan) next() Scene {
	s := p.scenes[0]
	p.scenes = p.scenes[1:]
	return s
}

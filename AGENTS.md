# Architecture

- Keep individual city sprite sheets and direction/frame metadata in a shared world-sprite module, so player and roaming characters use the same rendering and proportions without changing platformer art. Bind sheets by visually verified identity, not filename or upload order, since historical asset names are misassigned.
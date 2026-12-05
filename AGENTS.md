# Architecture

- Keep uploaded soundtrack and effect assignments in the shared audio catalog; recorded loops and one-shot effects use separate volume channels so settings remain consistent.

- City player movement uses held direction buttons and keyboard input, not destination pathfinding; keep NPC roaming independent so controls cannot move the player automatically.
- City roads use traced asphalt bands plus the original street mask; route planning and movement share car-aware walkability to avoid invisible barriers and crossing parked cars.
- The platformer canvas fills the desktop viewport using its existing logical resolution; retain contained sizing on touch devices to preserve the mobile HUD.
- Keep individual city sprite sheets and direction/frame metadata in a shared world-sprite module, so player and roaming characters use the same rendering and proportions without changing platformer art. Bind sheets by visually verified identity, not filename or upload order, since historical asset names are misassigned.
- Keep stage background alignment and bounded camera calculations in the shared camera module so rendering and movement use tested limits independently of sprite art.
- Scope level progress policies to the authenticated account ID stored as text in profile_id; this protects legacy records without changing their format.
- Authorize level management through protected user_roles and has_role, not the mutable profile admin flag; load UI permissions from the same server check.
- Reuse the platformer tile renderer in the post-login parade so floor art and square proportions stay consistent with stages.
<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Enemy character
- Enemy animation data and `AnimationPlayer` live in `src/game/enemy/animations.ts` (pure TS, no React/three) so the future Enemy AI can call `play(id)` directly; `EnemyModel` only reads a pose ref. Why: keep rig/clips modular and testable.
- The sword is one `Sword` component shown in exactly one socket (back, hand, ground), chosen per keyframe by `pose.socket`. Why: one source of truth for attachment.
- Arms and legs are two-bone chains. Two-handed clips author the sword itself (`gripX/Y/Z`, `bladeP/Y/R/T`, hips space) and BOTH arms solve to it with two-bone IK in `src/game/enemy/rig.ts`; one-handed clips use FK arm angles. `twoHand` blends between them. Why: elbows bend naturally and both fists stay on the hilt; rig.ts is shared by model and tests so tests check what is drawn.
- Clips with the sword behind the head (draw, sheath) declare a `lock` window; `AnimationPlayer.play()` queues requests made inside it. Why: cross-fading out mid-draw drags the blade through the helmet (enforced by `src/test/enemy-sword-clearance.test.ts`).

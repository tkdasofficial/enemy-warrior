import { createFileRoute } from "@tanstack/react-router";
import WarriorScene from "../components/WarriorScene";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Silver Warrior" }, { name: "description", content: "A blocky silver-armored warrior with a sword." }] }),
  component: WarriorScene,
});

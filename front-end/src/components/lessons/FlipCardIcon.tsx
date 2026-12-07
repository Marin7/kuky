import {
  BookOpen,
  CircleHelp,
  Eye,
  Info,
  Lightbulb,
  MessageCircle,
  Puzzle,
  Search,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import type { FlipCardIconId } from "@/lib/pageBlocks";

const ICONS: Record<FlipCardIconId, LucideIcon> = {
  info: Info,
  lightbulb: Lightbulb,
  question: CircleHelp,
  book: BookOpen,
  star: Star,
  eye: Eye,
  message: MessageCircle,
  search: Search,
  sparkles: Sparkles,
  puzzle: Puzzle,
};

/** A flip card's built-in icon (spec 080). Unknown ids fall back to the lightbulb. Decorative. */
export function FlipCardIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = ICONS[icon as FlipCardIconId] ?? Lightbulb;
  return <Icon className={className} aria-hidden="true" />;
}

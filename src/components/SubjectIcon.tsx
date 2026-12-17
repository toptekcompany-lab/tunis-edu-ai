import {
  Atom,
  BookOpen,
  Calculator,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Scale,
  Wrench,
} from "lucide-react";
import type { Subject } from "@/data/curriculum";

export default function SubjectIcon({
  name,
  className = "h-5 w-5",
}: {
  name: Subject["iconName"];
  className?: string;
}) {
  switch (name) {
    case "calculator":
      return <Calculator className={className} />;
    case "atom":
      return <Atom className={className} />;
    case "flask":
      return <FlaskConical className={className} />;
    case "leaf":
      return <Dna className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "landmark":
      return <Landmark className={className} />;
    case "cpu":
      return <Cpu className={className} />;
    case "wrench":
      return <Wrench className={className} />;
    case "languages":
      return <Languages className={className} />;
    case "scale":
      return <Scale className={className} />;
    default:
      return <Globe className={className} />;
  }
}

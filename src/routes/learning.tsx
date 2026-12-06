import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, ArrowUpRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
export const Route = createFileRoute("/learning")({
  head: () =>
    pageHead(
      "Learning & Opportunities",
      "Official learning resources, scholarships, programmes and competitions for builders.",
    ),
  component: Learning,
});
const resources = [
  {
    type: "Courses",
    name: "MIT OpenCourseWare",
    area: "Engineering & science",
    detail: "Open course materials from MIT. Learn the foundations behind your build.",
    url: "https://ocw.mit.edu/",
  },
  {
    type: "Courses",
    name: "Arduino Education",
    area: "Embedded & electronics",
    detail: "Practical learning pathways for circuits, sensors and connected projects.",
    url: "https://www.arduino.cc/education",
  },
  {
    type: "Courses",
    name: "freeCodeCamp",
    area: "Software & startup MVPs",
    detail: "Free project-based software development and certification courses.",
    url: "https://www.freecodecamp.org/learn/",
  },
  {
    type: "Programmes",
    name: "Y Combinator Startup School",
    area: "Founders & validation",
    detail: "Learn to validate an idea, talk to users and launch a startup.",
    url: "https://www.startupschool.org/",
  },
  {
    type: "Scholarships",
    name: "Erasmus Mundus",
    area: "International study",
    detail:
      "Explore joint masters programmes and scholarship opportunities. Check each programme’s eligibility and dates.",
    url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",
  },
  {
    type: "Competitions",
    name: "NASA Space Apps",
    area: "Science & open data",
    detail: "Official information and announcements for the global space and science challenge.",
    url: "https://www.spaceappschallenge.org/",
  },
  {
    type: "Programmes",
    name: "Google Summer of Code",
    area: "Open-source development",
    detail: "Official programme information, organizations and application timelines.",
    url: "https://summerofcode.withgoogle.com/",
  },
];
function Learning() {
  const [tab, setTab] = useState("All");
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="font-mono text-xs text-signal">LEARNING HUB / OPPORTUNITY UNIVERSE</p>
      <h1 className="mt-3 text-4xl font-bold">Learn it. Then build it.</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Official resources, open learning and the next place to take your work.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        {["All", "Courses", "Programmes", "Scholarships", "Competitions"].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "default" : "outline"}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resources
          .filter((r) => tab === "All" || r.type === tab)
          .map((r) => (
            <article
              key={r.name}
              className="flex flex-col rounded-md border border-border bg-card p-6"
            >
              <BookOpen className="size-6 text-signal" />
              <p className="mt-5 font-mono text-[10px] uppercase text-signal">
                {r.type} · {r.area}
              </p>
              <h2 className="mt-3 text-xl font-bold">{r.name}</h2>
              <p className="mb-6 mt-3 flex-1 text-sm leading-6 text-muted-foreground">{r.detail}</p>
              <Button asChild variant="outline">
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  Visit official resource
                  <ArrowUpRight />
                </a>
              </Button>
            </article>
          ))}
      </div>
      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-border py-7">
        <div>
          <GraduationCap className="mb-3 text-signal" />
          <h2 className="text-xl font-bold">Ready for a real challenge?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Put your learning to work in an upcoming hackathon.
          </p>
        </div>
        <Button asChild>
          <Link to="/hackathons">
            Browse hackathons
            <ArrowUpRight />
          </Link>
        </Button>
      </section>
    </div>
  );
}

---
title: Tool for Collaborative Planning in a Remote Setting
slug: collaborative-remote-planning-tool
published: 2026-12-09
description: >
  Introduce a tool that helps front-line managers align teams to the company's strategic direction
  and the org's goals.

---

<script>
  import Mermaid from "$lib/components/Mermaid.svelte";
</script>

As a manager of a fully distributed global team, I found that remote strategic planning was one of
the hardest unsolved problems facing the industry during COVID. After my first few years at
Bitwarden, the company created the budget for an annual Product/Engineering meetup in November to
prepare for the next year. This decision drastically increased the effectiveness of the
Product/Engineering org, helping horizontally align the direction with the larger company strategy,
moving towards a proactive planning approach rather than reactive planning to customer feedback. It
was surprising what a single week in-person did to team alignment and team cohesion.

This was a great decision bringing the leaders of the company together. However, it still left out
the perspectives and voices of the individual contributors with boots on the ground, some of the
most talented people that I had worked with. As a manager, I would prep with the team before going
to the annual planning conference so that we had a good idea of what we would like to focus on in
our DevOps vertical, and we would meet again after I returned to adjust plans based on what was
discussed and decided. And this is where the problem arose. We didn't have the budget to meetup to
plan and we barely had overlapping hours to have day-long synchronous planning sessions (the six of
use were in six different time zones).

One of my core beliefs as an engineering manager is that the best team that I can build is one of
smarter people than me: a team of engineers that have a deeper technical expertise than I have. If I
am the one with the deepest technical expertise in our practice area, I am forced to oscillate
between strategy and tactics multiple times a day, each with its own context switch, making me an
immediate bottleneck for the overall throughput of the team. As a manager, my primary job is to make
my team as effective as they can be, cultivating high performance team. While I pride myself in
being highly technical, this technicality is an asset to company alignment rather than something to
be deployed on the critical path of a project or program.

<Mermaid>
flowchart LR
    A(Planning) --> B(fa:fa-arrow-down Top-down)
    A --> C(fa:fa-arrow-up Bottom-up)
    C --> D(Delegate Ownership & Support)
    C --> E(Collaborative Ownership)
</Mermaid>

There are two ways in which planning can happen: 1) leadership (executives, product managers,
engineering managers, and tech leads) gets together and decides what to build, how it will be built,
and pass it along to the team (ie. an annual planning meeting), or 2) leadership sets the strategic
direction of the company and lets their teams collaborate on how to get there, with a trickle down
effect through the hierarchy of the company. One is top-down, and the other is bottom-up. I would
argue that both are needed for different situations (aka. situational leadership).

From bottom-up, there are two approaches to developing purpose (one of the three core pillars of
managing for high performance): delegating ownership and collaborative ownership. Again, these are
situational leadership tools. Delegating ownership is a great tool to to engage with Staff+
engineers and help develop Senior engineers, trusting them with a problem and coaching them along
the way. The collaborative ownership approach is different in that the entire team is working on the
same project or towards the same goal, where everyone has a different part to play and alignment of
mental models are critical.

This has been the largest area of growth for me in the last year: developing effective tools for
collaborative ownership. The key to success is aligned mental models. In a remote setting, we no
longer have a whiteboard to lean on to support quick mental model alignments. Where it was very
helpful in-person to draw and label boxes on a whiteboard, I have not found success in
collaboratively drawing boxes on a digital whiteboard. Nor is it time efficient for each individual
to go model their perspectives separately for every mental model alignment. 

This problem of aligning mental models is amplified in quarterly or annual planning where we build a
rough roadmap by looking into the future where we want to go, compare to current state and figure
out what we need to bridge the two. We have to align our mental models on current state, on future
state, and on the impact of the work that we would like to be done.

Assuming you have a list of initiatives (aligned to the organization's strategic drivers), team
pillars, or areas of focus, these need to be further broken down to the Epic and Story level.
Starting with the strategic driver or initiative, there is a brainstorming session on what Epics
need to happen to work towards achieving a goal. I find that a tree structure is helpful to
visualize how everything is vertically aligned into the organization's strategic drivers and the
overall mission of the company.

![Team Initiative Breakdown](/posts/0099/team-initiative-breakdown.png)

Once the tree of Epics have been created, each Epic is quickly described (to make sure everyone is
aligned) and a sticky note is added to a table like the purple sticky notes in the image. Then
working each the Deliverables for the Epic is defined. Activities that are required for the
Deliverables are captured in the blue sticky notes. Following industry standard project management,
Deliverables are the tangible artifacts that are built. Activities are the tasks required in order
to build the Deliverable. It is important to keep these as defined. Blue stickies is the active
work and the green is the thing that is being worked on.

![Collaborative Remote Planning Tool](/posts/0099/collaborative-remote-planning-tool.png)

To keep the brainstorming sessions moving, thoughts, open questions, and risks are all captured in
their own color. This not only adds contextual value that can be used to convert these into more
defined tasks later, but it also removes mental blocks from team members as they are flowing through
brainstorming. These are really important when brainstorming with engineers that happen to
rabbit-trail easily, get caught up in the details, or are concerned about a risk. When an engineer
brings up a risk, the simple act of capturing it in a pink sticky often makes them feel heard and
allows them to move on to additional brainstorming. Once the work is roughly sketched out in
Activities and Deliverables, the team can get a gut check on the effort the Epic will require and
effective roadmap planning can be done.

I reach for this tool often: when breaking down an ambiguous project, planning out a team's next
quarter, or for general team purpose building. It pairs nicely with collaborative whiteboarding
software like Mural or Miro. Next time you have the need to break down a project with a group of
remote colleagues, give this a try.

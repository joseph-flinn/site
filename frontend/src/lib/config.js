import { dev } from "$app/environment";


export const siteTitle = "";
export const siteDescription = "";
export const url = dev ? "https:localhost:5173" : "https:/joseph.flinnlab.com"

export const siteNav = [
  {"name": "home", "path": "/"},
  {"name": "posts", "path": "/posts"},
  {"name": "series", "path": "/series"},
  {"name": "drip", "path": "/drip"},
  {"name": "about", "path": "/about"}
];


export const introCopy = "I'm Joseph Flinn, an engineering manager focused on empowering teams to reach their highest potential through curiosity and continuous improvement. I create inclusive, psychologically-safe environments where every team member's voice matters. My systems thinking approach to continuous improvement reinforces a safe environment while driving technical excellence with a balance between the short and long term goals. I have built an expertise in improving Engineering Operations across the SDLC: from Design to final value delivery to end users.";
export const popularPosts = [
  { "title": "[Manager Retro] Accountability in Hierarchical Systems", "slug": "retro-accountability-hierarchical-systems"},
  { "title": "Learning Through Writing", "slug": "learning-through-writing"},
  { "title": "Always Question Your Assumptions", "slug": "st-question-your-assumptions"},
  { "title": "Graph Theory of Organizational Communication", "slug": "graph-theory-of-org-comms"}
]

export const aboutCopy = "A thirst for learning is at the core of who I am. I want to know how it works. I want to understand how different people think. I want to appreciate the complexities of the social systems in which I am a member. To have a feeling of continued purpose, I need to be continually learning. Everyone that I meet has something to teach me, and I bring this curiosity into every team that I am on.\n\nContinuous improvement is a natural outcome of continuous learning. Systems thinking has heavily impacted both how I perceive learning and how I approach continuous improvement on teams. One of the core tenants of systems thinking is that failures are often the fault of a flawed system rather than a flawed subsystem (_Thinking in Systems_). In other words, failures often attributed to an individual are more likely to be a system failure rather than a failure of that individual. The best way to improve a system or a team is to blamelessly search for the systemic failures and work to make sure they do not happen again.\n\nI build blameless environments where systemic failures can be found and fixed by cultivating psychological safety. Psychological safety can only be built on the trust that the leader is looking out for their entire team and is putting the team's welfare and success above their own (_Leaders Eat Last_). My team's success in the organization is more important to me than my own success. I find my personal success in watching my team grow and deliver extraordinary results rather than being seen as the one delivering the value.\n\nGreat leaders are the ones that give all credit to their teams when they win and accept all responsibility when the team fails (_Extreme Ownership_). They amplify voices that may not otherwise be heard over pushing their own ideas and agendas. The behavior of great leaders reinforce the trust that they have in their teams and that their teams have in them. Striving to be a great leader is the hardest thing that I have done, but it is the most rewarding. It is not glamorous work, but it is fulfilling and it is needed now more than ever."
export const aiValues = "I identify as a writer and I believe that writing is at the center of critical thinking (read more [here](/posts/learning-through-writing)). In this age of LLMs and generative AI, style and voice has become my most important value in writing. Style and voice can only be created or found through the grit and repetition of actually doing the writing. As such, I do not use LLM-generated content for prose, especially on this blog.\n\nI, however, do use LLMs for some parts of this blog. I lean on LLM technology to do the bulk of the code generation. The approach that I take will be covered in a later blog post. I also do use LLMs to proofread a blog post, but have strong boundaries around it only making suggestions for changes for typos and to point out where sentences do not flow (but not to give suggestions for what the changes should be). The decision to manually make that change is fully under my control, and I make the actual change so that if there is a grammatical issue that I need to fix, I am the one fixing it and I learn what I need to do and how to think in the future. This workflow will be the subject of a future blog post."

export const skillsData = {
  "Leadership": [
    "Curiosity-first",
    "Systems Thinking",
    "Psychological safety",
    "Strategic Thinking",
    "Situational Leadership"
  ],
  "Management": [
    "People-first",
    "Organizational alignment",
    "Manageing for high performance",
    "Effective feedback with PSBI",
    "Continuous improvement",
    "Lean, Scrum, SAFe"
  ],
  "Technical": [ 
    "CI/CD",
    "Kubernetes",
    "Python",
    "Javascript",
    "Linux",
    "Terraform",
    "Azure",
    "AWS"
  ]
}

export const influentialBooks =  [
  { "title": "Leaders Eat Last", "author": "Simon Sinek", "link": "https://simonsinek.com/books/leaders-eat-last/" },
  { "title": "Thinking in Systems", "author": "Donella H. Meadows", "link": "https://systemdynamics.org/shop/uncategorized/thinking-in-systems-a-primer/"},
  { "title": "Extreme Ownership", "author": "Jocko Willink, Leif Babin", "link": "https://www.amazon.com/Extreme-Ownership-U-S-Navy-SEALs/dp/1250067057"},
  { "title": "Dare to Lead", "author": "Brené Brown", "link": "https://brenebrown.com/book/dare-to-lead/"},
  { "title": "Accelerate", "author": "Nichole Forsgren, Jez Humble, Gene Kim", "link": "https://itrevolution.com/product/accelerate/"}, 
  { "title": "Never Split the Difference", "author": "Chris Voss", "link": "https://www.blackswanltd.com/never-split-the-difference"},
  { "title": "Supercommunicators", "author": "Charles Duhigg", "link": "https://www.charlesduhigg.com/supercommunicators"},
  { "title": "Winning at New Products", "author": "Robert G. Cooper", "link": "https://www.hachettebookgroup.com/titles/robert-g-cooper/winning-at-new-products/9780465093335/"}
]

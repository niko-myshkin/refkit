import assets from '@/assets';
import { Page } from '@/components/landing/page';
import {
  Header,
  Hero,
  Split,
  Wide,
  Agents,
  Faq,
  Cta,
  Footer,
} from '@/components/landing/sections';

export default function Screen() {
  return (
    <Page accent="#5FD3B4" pair="Newsreader + Hanken Grotesk" corners="soft">
      <Header name="Refkit" logo={assets.img7} tagline="Open-source beta" />
      <Hero
        layout="center"
        headline="Save. Compose."
        headlineMuted="Ship."
        sub="Refkit is a library and canvas for Claude Code and Codex, on your Mac. Save the sites, images and notes you like. Chain steps on a canvas and your agent turns them into brand directions, screens and pages, or reads them while it codes."
        cta="View on GitHub"
        href="https://github.com/niko-myshkin/refkit"
        image={assets.img6}
        imageAlt="Canvas frame: references, a brief and agent steps on one canvas"
      />
      <Split
        title="Save anything."
        titleMuted="Keep the source."
        points={["Links, images, videos, articles, notes and music land in one library. Every saved link keeps where it came from, and the agent writes a short gist as it lands."]}
        image={assets.img5}
        imageAlt="Library frame: a folder of saved sites, images and notes, each card with its source"
        imageSide="right"
      />
      <Split
        title="Find by meaning."
        titleMuted="Follow the thread."
        points={["Build the graph and Refkit pulls the ideas out of your cards, then links the cards that share one. Open a card and keep going."]}
        image={assets.img4}
        imageAlt="Graph frame: a card in the middle and the materials that share its ideas around it"
        imageSide="left"
      />
      <Wide
        title="You decide what changes."
        titleMuted="Nothing moves until you say so."
        text="The agent proposes changes to the canvas, and nothing changes until you press Accept."
        image={assets.img1}
        imageAlt="Proposal frame: the agent proposal bar with Accept and Decline above the canvas"
      />
      <Split
        title="Ask your library."
        points={["Ask a question and get an answer from what you saved, with links to every card it used."]}
        image={assets.img3}
        imageAlt="Agent frame: the agent panel answers from the saved materials and names the cards it used"
        imageSide="right"
      />
      <Wide
        title="Review it."
        titleMuted="Hand it off."
        text="Pin notes on the screen and the agent applies them. Download the HTML or copy it for your coding agent."
        image={assets.img2}
        imageAlt="Review frame: a finished page with pinned notes for the agent"
      />
      <Agents
        title="Works with your agent."
        titleMuted="Claude Code or Codex."
        text="Refkit runs its steps through the agent you already use, and that agent can read the library from any project you connect."
      />
      <Faq
        title="Questions"
        items={[
          { question: 'What is a chain?', answer: 'A chain is connected steps: saved materials, instructions, agent steps, choices and results. Steps that need your choice wait for it.' },
          { question: 'Which models does it use?', answer: 'Each step runs on its own model, from the agent you are signed in to.' },
          { question: 'Can the agent change my library?', answer: 'The agent cannot change your library on its own. Its edits wait for your approval.' },
          { question: 'Is my data local?', answer: 'Materials, metadata and memory are files in a folder on your Mac. When you run a step, its prompt and inputs go to the model provider through your agent.' },
          { question: 'Can I use it today?', answer: 'Yes, under the MIT license. It needs macOS, Node.js, Chrome and Claude Code or Codex.' },
        ]}
      />
      <Cta
        title="Everything you saved, working for you."
        button="View on GitHub"
        note="Runs locally on your Mac, no sign-up."
        href="https://github.com/niko-myshkin/refkit"
      />
      <Footer name="Refkit" logo={assets.img7} tagline="Library and canvas" />
    </Page>
  );
}

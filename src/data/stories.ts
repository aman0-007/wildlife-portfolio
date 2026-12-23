import type { Story } from './types';

export const stories: Story[] = [
  {
    slug: 'a-morning-in-the-forest', title: 'A Morning in the Forest', location: 'veluwe', date: 'October 2025', layout: 'bleed',
    cover: 'forest-light', photos: ['deer-forest', 'owl-autumn', 'mushroom', 'forest-path', 'fox-kit', 'deer-fawn'],
    intro: 'No expedition, no guide, no plan. One wood, forty minutes from a railway station, from five in the morning until the first dog walker.',
    blocks: [
      { type: 'text', body: ['The alarm is the worst part, so I will skip it. By ten past five I am on the sand path with a torch pointed at my boots, trying to walk like someone who weighs less.', 'A forest before dawn is not silent. It drips and ticks. Something small is always leaving. The trick is to find a tree the width of your back, lean on it, and stop being an event.'] },
      { type: 'full', photo: 'forest-path' },
      { type: 'text', heading: 'Antlers first', body: ['For the first half hour there is nothing to photograph and barely anything to see. Then the dark between two trunks turned out to have a shape in it. Antlers, quite still, at the height of my own head.', 'He had known about me for a while. I raised the camera over the space of a minute, the way you would move around a sleeping child, and took four frames at a shutter speed I would be embarrassed to print here. One is sharp.'] },
      { type: 'aside', photo: 'deer-forest', body: ['When it was light enough to see my own hands, he turned and walked into the trees without any hurry.', 'I stayed where I was for another twenty minutes. There is no rule about this. It just seems polite.'] },
      { type: 'quote', body: 'I had been photographing the leaves for ten minutes when I noticed one of them blink.' },
      { type: 'pair', photos: ['owl-autumn', 'mushroom'] },
      { type: 'text', body: ['The owl was a gift. The mushroom took longer, because it involved lying in a puddle.', 'At nine a spaniel arrived, followed by its owner, who asked if there was anything about. Not much, I said, and offered them some tea.'] },
    ],
  },
  {
    slug: 'tracking-the-elusive-leopard', title: 'Tracking the Elusive Leopard', location: 'panna', date: 'February 2025', layout: 'split',
    cover: 'leopard-backlit', photos: ['leopard-ledge', 'leopard-profile', 'leopard-asleep', 'leopard-eye'],
    intro: 'Twelve days above the Ken gorge, looking for one female on eleven square kilometres of rock. She was there from the first evening. I was the one who had to be found.',
    blocks: [
      { type: 'text', body: ['On the first evening the tracker showed me a print in the dust beside our own tyre mark. It was on top of the tyre mark. We had driven through at four, and she had walked behind us at some point after that, for a while, and then lost interest.', 'That was day one. It was the closest I would knowingly be to her for more than a week.'] },
      { type: 'text', heading: 'Reading everything else', body: ['You cannot look for a leopard. You look for a langur sitting badly, a treepie making a fuss, a herd of chital all pointing the same way. We drove very little. Most days we stopped the engine by seven and listened until the heat made it pointless.', 'By day six I had many pictures of rocks. By day nine I had opinions about the rocks.'] },
      { type: 'aside', photo: 'leopard-ledge', body: ['There was a ledge halfway up the east wall that caught the sun for about four minutes, just after eight. It was the only warm stone on that side of the gorge.', 'If I were a cat, I said to the tracker. He had been waiting for me to say it since Tuesday.'] },
      { type: 'quote', body: 'By day six I had many pictures of rocks. By day nine I had opinions about the rocks.' },
      { type: 'pair', photos: ['leopard-profile', 'leopard-asleep'] },
      { type: 'text', body: ['She came on the eleventh day, in the evening, through tall grass with the light directly behind her. It lasted perhaps ninety seconds. She stopped, turned her head and considered something far beyond me, and every hair on her outline caught fire.', 'I have been asked what settings I used. I honestly do not know. I remember that I had stopped breathing, and that the tracker, who has seen hundreds, had taken off his cap.'] },
      { type: 'full', photo: 'leopard-backlit' },
    ],
  },
  {
    slug: 'life-around-the-wetlands', title: 'Life Around the Wetlands', location: 'blackwater', date: 'March to June 2024', layout: 'panorama',
    cover: 'eagle-reflection', photos: ['osprey-landing', 'terrapin', 'owl-barred', 'eagle-portrait', 'frog-bull'],
    intro: 'One spring in a tidal marsh that is slowly going under the water, and everyone who still has business there.',
    blocks: [
      { type: 'text', body: ['A marsh has no view. It is flat, brown and wet, and from the road it looks like something waiting to be finished. You have to get down to its own height, which is about that of a duck.', 'I rented a room over a bait shop and a boat with an opinion about starting. Twice a day the tide came in, and rearranged my plans along with everything else.'] },
      { type: 'full', photo: 'eagle-reflection' },
      { type: 'text', heading: 'The same dead pines', body: ['The eagles are here all year. The ospreys come back in March, to the same trees, and the argument starts again exactly where it stopped. The osprey catches the fish. The eagle catches the osprey’s attention. The fish usually ends up with the eagle.'] },
      { type: 'pair', photos: ['osprey-landing', 'eagle-portrait'] },
      { type: 'aside', photo: 'terrapin', body: ['In June the terrapins walk. The females leave the creek to find sand above the high-water line, and there is less of it each year, because there is less of everything above the high-water line.', 'I lay on the road shoulder for one of them and held up a pickup. The driver got out, and watched her across too.'] },
      { type: 'quote', body: 'Twice a day the tide came in, and rearranged my plans along with everything else.' },
      { type: 'pair', photos: ['frog-bull', 'owl-barred'] },
      { type: 'text', body: ['Where the pines stand in water now, they are dying from the roots up. The birds like dead pines, for as long as they stay standing. It makes for beautiful photographs, and I have tried to be careful about that.'] },
    ],
  },
  {
    slug: 'the-world-of-migratory-birds', title: 'The World of Migratory Birds', location: 'hortobagy', date: 'October 2025', layout: 'triptych',
    cover: 'cranes', photos: ['cranes', 'swan', 'heron', 'owl-pair', 'owl-little'],
    intro: 'Each autumn the cranes stop on the Hungarian steppe to eat, argue and wait for the wind. For three weeks I kept their hours.',
    blocks: [
      { type: 'text', body: ['The sound arrives first: a rolling, wooden sort of trumpet, from much further off than seems reasonable. You look for it in the wrong part of the sky. Then there is a line, and another line behind it, and after ten minutes you stop counting lines.', 'They feed on the harvested maize all day and sleep standing in shallow water, where a fox would have to splash. So the photographs are at either end of the day, and the middle is for soup.'] },
      { type: 'full', photo: 'cranes' },
      { type: 'text', heading: 'Those who stay', body: ['Not everybody is leaving. The farm where I slept has a pair of little owls that have never been further than the barn. They watched the great migration of the Western Palearctic from a fence post, with visible scepticism.'] },
      { type: 'pair', photos: ['owl-pair', 'swan'] },
      { type: 'quote', body: 'An hour of standing for one second of fishing. I recognised the ratio.' },
      { type: 'aside', photo: 'heron', body: ['On the last night the wind went round to the north. The farmer noticed before I did, and said only that I should get up early.', 'By sunrise they were going, spiralling up on the first warm air until the spirals broke into lines and the lines went south. By noon the fields were just fields.'] },
      { type: 'text', body: ['It took a day to get used to the quiet. The owls had it back to normal by evening.'] },
    ],
  },
];

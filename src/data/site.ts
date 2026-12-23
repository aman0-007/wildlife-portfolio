/** Everything about the photographer and the site itself. */
export const site = {
  name: 'Rohan Devrai',
  tagline: 'Capturing the untamed beauty of nature.',
  seo: {
    title: 'Rohan Devrai wildlife photography',
    description: 'Wildlife and nature photography by Rohan Devrai: tigers, leopards, elephants, birds and the forests they live in, with stories from the field.',
  },
  /** Shows who made the sample photographs, and marks sample text. Turn off once everything is your own. */
  showSampleCredits: true,
  /** Photo ids that open the site, in order. Wide photographs with a quiet lower left work best. */
  hero: ['tiger-drinking', 'leopard-backlit', 'elephant-sunset', 'owl-autumn'],
  contactPhoto: 'deer-dusk',
  about: {
    portrait: 'portrait',
    greeting: 'I learned to wait before I learned to photograph.',
    bio: [
      'I grew up at the edge of a forest, in a house where dinner stopped if someone heard a langur call. My first camera was borrowed and mostly recorded the places animals had just left.',
      'I still spend more of each year sitting than shooting. These days I work between the central Indian forests and wherever the birds are going, on my own projects and on assignment for people who care how an animal is shown.',
    ],
    philosophy: [
      'No baiting, no calls, no drones over nests, and no crowding. If the animal changes what it is doing because of me, I am too close, and the photograph is of my mistake.',
      'I would rather show a tiger small in its forest than large against nothing. The place is half of the portrait.',
    ],
    /** Slugs from species.ts */
    favourites: ['leopards', 'owls', 'kingfishers', 'elephants'],
    favouriteNotes: {
      leopards: 'Because you only ever see them after they have finished watching you.',
      owls: 'Because they make you work in bad light, and reward it.',
      kingfishers: 'Because I have missed the dive several hundred times.',
      elephants: 'Because a family of them will rearrange your sense of time.',
    } as Record<string, string>,
    record: [
      { value: '16', label: 'years in the field' },
      { value: '14', label: 'countries photographed' },
      { value: '32', label: 'forests, parks and sanctuaries' },
    ],
    places: 'Among them Kanha, Panna, Keoladeo, the Serengeti, Amboseli, Kruger, the Okavango, Hortobágy and Dovrefjell.',
  },
  contact: {
    email: 'hello@example.com',
    instagram: { handle: '@yourhandle', url: 'https://www.instagram.com/' },
    invitation: 'For assignments, collaborations and licences, or to tell me about an animal you saw.',
    replyNote: 'I answer from wherever there is signal, usually within a few days.',
    /**
     * A URL that accepts the enquiry as a JSON POST, for example a Formspree form.
     * While it is empty, the form prepares an email for the visitor to send instead.
     */
    formEndpoint: '',
  },
};

import { config, fields, collection, singleton } from "@keystatic/core";

export default config({
  storage: { kind: "local" },
  collections: {
    projects: collection({
      label: "Projects",
      slugField: "title",
      path: "src/content/projects/*/",
      format: { contentField: "body" },
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        short: fields.text({
          label: "Short Title (for tags and headings, optional)",
        }),
        venue: fields.text({
          label: "Where and When (for example: J. Neurosci. 2026)",
        }),
        world: fields.select({
          label: "Animated World",
          description: "Which moving picture belongs to this study",
          options: [
            { label: "None (uses the cover image)", value: "" },
            { label: "Two punched tapes (Chimeric Music)", value: "chimera" },
            { label: "Tunnel of leaping cats (Temporal Integration)", value: "temporal" },
            { label: "Mountains of brainstem responses (ABR)", value: "abr" },
            { label: "Snow on a screen (Speech in Noise)", value: "speech" },
            { label: "Figures of two tones (Consonance)", value: "consonance" },
          ],
          defaultValue: "",
        }),
        description: fields.text({
          label: "Short Description",
          multiline: true,
        }),
        cover: fields.image({
          label: "Cover Image",
          directory: "public/images/projects",
          publicPath: "/images/projects",
        }),
        tags: fields.array(fields.text({ label: "Tag" }), {
          label: "Tags",
          itemLabel: (props) => props.value,
        }),
        featured: fields.checkbox({
          label: "Featured on Homepage",
          defaultValue: false,
        }),
        date: fields.date({ label: "Date" }),
        links: fields.object({
          github: fields.url({ label: "GitHub URL" }),
          paper: fields.url({ label: "Paper URL" }),
          demo: fields.url({ label: "Demo URL" }),
          dataset: fields.url({ label: "Dataset URL" }),
          poster: fields.url({ label: "Poster URL" }),
        }),
        body: fields.markdoc({ label: "Body" }),
      },
    }),
    posts: collection({
      label: "Blog Posts",
      slugField: "title",
      path: "src/content/posts/*/",
      format: { contentField: "body" },
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        date: fields.date({
          label: "Date",
          validation: { isRequired: true },
        }),
        description: fields.text({
          label: "Description",
          multiline: true,
        }),
        tags: fields.array(fields.text({ label: "Tag" }), {
          label: "Tags",
          itemLabel: (props) => props.value,
        }),
        cover: fields.image({
          label: "Cover Image",
          directory: "public/images/posts",
          publicPath: "/images/posts",
        }),
        body: fields.markdoc({ label: "Body" }),
      },
    }),
    news: collection({
      label: "News",
      slugField: "title",
      path: "src/content/news/*/",
      format: { contentField: "body" },
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        date: fields.date({
          label: "Date",
          validation: { isRequired: true },
        }),
        category: fields.select({
          label: "Category",
          options: [
            { label: "Invited Talk", value: "talk" },
            { label: "Event", value: "event" },
            { label: "Media / Press", value: "press" },
          ],
          defaultValue: "talk",
        }),
        location: fields.text({ label: "Location / Venue" }),
        description: fields.text({ label: "Description", multiline: true }),
        link: fields.url({ label: "Link (optional)" }),
        body: fields.markdoc({ label: "Body" }),
      },
    }),
  },
  singletons: {
    about: singleton({
      label: "About",
      path: "src/content/singletons/about",
      format: { data: "json" },
      schema: {
        bioShort: fields.text({
          label: "Short Bio (homepage)",
          multiline: true,
        }),
        bioFull: fields.text({ label: "Full Bio", multiline: true }),
        researchInterests: fields.text({
          label: "Research Interests",
          multiline: true,
        }),
        photo: fields.image({
          label: "Profile Photo",
          directory: "public/images",
          publicPath: "/images",
        }),
      },
    }),
    cv: singleton({
      label: "CV",
      path: "src/content/singletons/cv",
      format: { data: "json" },
      schema: {
        education: fields.array(
          fields.object({
            degree: fields.text({ label: "Degree" }),
            institution: fields.text({ label: "Institution" }),
            year: fields.text({ label: "Year" }),
            description: fields.text({
              label: "Description",
              multiline: true,
            }),
          }),
          {
            label: "Education",
            itemLabel: (props) => props.fields.institution.value,
          }
        ),
        experience: fields.array(
          fields.object({
            title: fields.text({ label: "Title" }),
            institution: fields.text({ label: "Institution" }),
            year: fields.text({ label: "Year" }),
            description: fields.text({
              label: "Description",
              multiline: true,
            }),
          }),
          {
            label: "Experience",
            itemLabel: (props) => props.fields.title.value,
          }
        ),
        awards: fields.array(
          fields.object({
            title: fields.text({ label: "Title" }),
            year: fields.text({ label: "Year" }),
          }),
          {
            label: "Awards",
            itemLabel: (props) => props.fields.title.value,
          }
        ),
        skills: fields.array(fields.text({ label: "Skill" }), {
          label: "Skills",
        }),
        languages: fields.array(fields.text({ label: "Language" }), {
          label: "Languages",
        }),
        conferences: fields.array(
          fields.object({
            title: fields.text({ label: "Title" }),
            venue: fields.text({ label: "Venue" }),
            type: fields.text({ label: "Type (Poster / Podium Talk)" }),
            year: fields.text({ label: "Year" }),
          }),
          {
            label: "Conferences & Presentations",
            itemLabel: (props) => props.fields.title.value,
          }
        ),
        memberships: fields.array(
          fields.object({
            name: fields.text({ label: "Organization" }),
            description: fields.text({
              label: "Role/Description",
              multiline: true,
            }),
          }),
          {
            label: "Professional Memberships",
            itemLabel: (props) => props.fields.name.value,
          }
        ),
      },
    }),
    site: singleton({
      label: "Site Settings",
      path: "src/content/singletons/site",
      format: { data: "json" },
      schema: {
        name: fields.text({
          label: "Name",
          defaultValue: "Tong Shan",
        }),
        tagline: fields.text({
          label: "Tagline",
          defaultValue: "Researcher / Engineer / Creator",
        }),
        email: fields.text({ label: "Email" }),
        githubUrl: fields.url({ label: "GitHub URL" }),
        linkedinUrl: fields.url({ label: "LinkedIn URL" }),
        scholarUrl: fields.url({ label: "Google Scholar URL" }),
        mediumUrl: fields.url({ label: "Medium URL" }),
        substackUrl: fields.url({ label: "Substack URL" }),
        xUrl: fields.url({ label: "X (Twitter) URL" }),
        musicUrl: fields.url({ label: "Music Portfolio URL" }),
        formspreeId: fields.text({ label: "Formspree Form ID" }),
        cvPdfPath: fields.text({
          label: "CV PDF Path",
          defaultValue: "/files/cv.pdf",
        }),
      },
    }),
  },
});

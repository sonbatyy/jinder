# Licences and originality

A record of what RCRUT is built from and who owns it, kept so the answer is on
file rather than reconstructed later.

## Code dependencies

Every runtime and build dependency is permissively licensed and free for
commercial use. Checked against the licence field each package ships:

| Package | Licence |
| --- | --- |
| next, react, react-dom | MIT |
| motion | MIT |
| clsx, jose, zod | MIT |
| tailwindcss, @tailwindcss/postcss | MIT |
| prisma, @prisma/client | Apache 2.0 |
| typescript | Apache 2.0 |
| bcryptjs | BSD 3 Clause |
| tsx, @types/* | MIT |

None are copyleft. Nothing here obliges RCRUT to publish its own source.

## Fonts

All three are served through `next/font/google`, which self hosts them at build
time, so no third party is called at runtime and no tracking pixel rides along.

| Face | Used for | Licence |
| --- | --- | --- |
| Archivo Black | the wordmark and headlines | SIL Open Font License 1.1 |
| Montserrat | body copy | SIL Open Font License 1.1 |
| Geist Mono | code and reference numbers | SIL Open Font License 1.1 |

The SIL OFL permits commercial use, embedding and modification. Its one real
condition is that a modified font may not be sold on its own under the original
name, which is not something a product does.

## Artwork and copy

Drawn or written for this project, not sourced:

- The heart, the logo tile, and every icon in `src/components/icons.tsx` are
  inline SVG paths written here. There is no icon package and no traced asset.
- The illustrations in `src/components/illustrations.tsx` are the same.
- Every string in the interface, the help centre, the guides and the marketing
  pages was written for RCRUT.
- The palette is a set of hex values chosen against measured contrast ratios.
  Colours are not copyrightable, and these are not lifted from anybody.

## Data

- The city, language, skill and job title lists are factual compilations, and
  facts are not copyrightable. They were assembled here rather than scraped
  from a licensed database.
- The demo and generated candidates are invented. The names are drawn from a
  pool of common given names and surnames combined at random, so any resemblance
  to a real person is coincidence rather than a record about them.

## What this file does not cover

Licensing is only half the question and the smaller half. Two things sit
outside it and want a lawyer rather than a developer:

1. **The name.** RCRUT has not been searched against any trademark register.
   Before it goes on anything public, check it in the classes that matter
   (software, employment services) in the territories you intend to operate in.
2. **The interaction.** Swipe to match is claimed by a US patent held by the
   company best known for it, and that company has litigated over it. Nothing
   in this repository copies their code, their artwork or their visual identity,
   and the signature gradient here is built from this product's own accent
   rather than theirs. That is a defence against copyright and trade dress, and
   it is not a defence against a patent. Take advice before launching
   commercially in the United States.

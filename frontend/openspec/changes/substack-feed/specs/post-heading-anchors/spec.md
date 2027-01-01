# Spec Delta

## Purpose

Gives every heading in a blog post a stable id, so readers and other channels (such as the Substack mirror) can link straight to a section.

## ADDED Requirements

### Requirement: Headings have ids
Every `h1`–`h6` heading in a rendered blog post SHALL have an `id` attribute made from its text: lowercased, spaces as hyphens, punctuation removed (GitHub-style slugs).

#### Scenario: Heading id from text
- **WHEN** post `consuming-books` is built
- **THEN** the heading "Zettelkasten Method (my flavor)" has `id="zettelkasten-method-my-flavor"`

### Requirement: Duplicate headings get unique ids
When two headings in the same post would get the same id, later ones SHALL get a numeric suffix (`-1`, `-2`, …) in order of appearance.

#### Scenario: Repeated heading text
- **WHEN** a post has two headings both titled "Notes"
- **THEN** their ids are `notes` and `notes-1`

### Requirement: Post appearance unchanged
Adding heading ids SHALL NOT change how posts look or read; only `id` attributes are added.

#### Scenario: Only ids differ
- **WHEN** the built post pages are compared before and after the change, ignoring build hashes
- **THEN** the only differences are added `id` attributes on headings

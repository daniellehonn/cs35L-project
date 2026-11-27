# CS 35L Project Instructions

## Before Making Changes

- Read the relevant existing code and explain your proposed design before implementing.
- Ask for clarification when requirements, acceptance criteria, boundaries, or edge cases are unclear.
- Keep changes focused on the requested task.
- For significant design decisions, explain the alternatives and tradeoffs before implementation.

## Design Principles

When making changes, follow these design philosophies:

- React SPA.
- SOLID.
- ACID database transactions, where applicable.
- TDD / test-driven generation.
- Code reuse within reason, including existing project components and open-source components such as React Bits for the frontend.
- Clear interfaces and information hiding: keep implementation details behind interfaces so changes stay contained.
- Avoid unnecessary code duplication by extracting genuinely shared behavior.
- Use meaningful names and keep code readable.
- Carefully consider new dependencies. Evaluate their fit, maintenance, and integration costs, and keep dependency versions reproducible.

When reusing code:

- Check whether the project already contains a suitable component or utility.
- Check that the reused code's assumptions fit our application.
- Test reused code in our application's context.
- Record its source and preserve required attribution.

## TDD Testing Workflow

For behavior changes, work in small slices using Red, Green, Refactor.

### 1. Red

- Write or propose tests based on the requirements.
- Let me review generated tests before implementation.
- Test observable behavior rather than implementation details.
- Include relevant boundaries, edge cases, and meaningful assertions.
- Run the tests and confirm that new tests fail for the expected reason.

**Stop. I will write the commit. Wait for me to tell you to continue.**

### 2. Green

- Implement a solution that satisfies the requirements.
- Keep the implementation focused on the current slice.
- Run the new tests and relevant existing tests. They should pass.

**Stop. I will write the commit. Wait for me to tell you to continue.**

### 3. Refactor

- Refactor where useful without changing the intended behavior.
- Improve readability, naming, structure, and unnecessary duplication.
- Rerun the relevant tests and confirm they still pass.

**Stop. I will write the commit. Wait for me to tell you to continue.**

Do not weaken accepted tests just to make the implementation pass.

Do not create commits automatically.

## GenAI Documentation

Document every prompt that results in changes to a file.

- Preserve previous GenAI annotations.
- Assign each prompt a unique ID and use the same ID in the documentation block and corresponding code sections.
- Use valid comment syntax for each file type. The examples below use JavaScript comments.
- Record unavailable model or reasoning effort information as "Unavailable."
- Leave reflections for me to write after reviewing and processing the results. Keep "Waiting for Reflection" until I provide my reflection.

### File Documentation Block

At the beginning of each file you change, add a documentation block for each prompt that results in changes to that file:

```js
// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "[Unique prompt ID.]"
// [GenAI Use] Prompt: "[Full prompt.]"
// [GenAI Use] Model & effort: "[Model and reasoning effort, if available.]"
// [GenAI Use] Context: "[Files used as context.]"
// [GenAI Use] Chat output: "[Your response/explanation.]"
// [GenAI Use] Changes made/location: "[What changed and where to find it by component, function, or section, rather than line number.]"
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------
```

### Generated Code Sections

Since you will be writing code in files that already contain code, mark the sections you change or write:

```js
// [GenAI Use] Prompt ID: "[Matching prompt ID.]"
// [GenAI Use] Prompt: "[Short summary matching the full prompt at the beginning of the file.]"
// [GenAI Use] LLM Response Start

[Your code changes.]

// [GenAI Use] LLM Response End
```

## Chat Explanations

Your chat output should always include an explanation.

After making changes, explain:

- What changed and where.
- Why the changes meet my requirements.
- Which tests or checks you actually ran.
- The results of those checks.
- Anything you could not verify or that still needs my review.
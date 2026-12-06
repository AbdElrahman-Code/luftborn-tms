# LuftbornTms

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.31.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Known limitations

These come from the decision to match the Figma file exactly (`docs/DESIGN.md` §9). Measurements are in `docs/design/fidelity-report.md`.

- **Colour contrast.** Five Figma colour pairs are below WCAG AA 4.5:1 for normal text: Medium badge #F57C00 on #FFF3E0, Low badge #388E3C on #FFF3E0, High badge #D32F2F on #FFEBEE, muted meta #757575 on the overdue fill #FFEBEE, and the success delta #388E3C on white. They are kept on purpose.
- **Emoji rendering.** Icons are the exact characters from Figma's text nodes, drawn by the platform emoji font (`"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"`). They match Figma on macOS. Windows and Linux draw their own emoji designs at the same size and position.
- **Overdue stripe.** The red stripe marks overdue tasks, not High priority, as in Figma.
- **Bundle budget.** The initial bundle (about 645 kB raw, 162 kB transferred) is over the 500 kB warning budget. `header.scss` and `task-filter-bar.scss` are slightly over the 4 kB component-style budget.

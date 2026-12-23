import 'framework7-react';
import type { ReactNode } from 'react';

// Framework7's class components render children, but its React 17 declarations leave them implicit.
declare module 'framework7-react' {
  namespace AccordionContent {
    interface Props { children?: ReactNode }
  }
  namespace Block {
    interface Props { children?: ReactNode }
  }
  namespace F7App {
    interface Props { children?: ReactNode }
  }
  namespace Link {
    interface Props { children?: ReactNode }
  }
  namespace List {
    interface Props { children?: ReactNode }
  }
  namespace ListItem {
    interface Props { children?: ReactNode }
  }
  namespace Navbar {
    interface Props { children?: ReactNode }
  }
  namespace NavLeft {
    interface Props { children?: ReactNode }
  }
  namespace NavRight {
    interface Props { children?: ReactNode }
  }
  namespace Page {
    interface Props { children?: ReactNode }
  }
  namespace Panel {
    interface Props { children?: ReactNode }
  }
  namespace View {
    interface Props { children?: ReactNode }
  }
}

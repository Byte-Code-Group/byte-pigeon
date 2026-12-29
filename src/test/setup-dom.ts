import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

// jsdom não tem scrollIntoView, usado pela lista com busca.
Element.prototype.scrollIntoView = () => {};

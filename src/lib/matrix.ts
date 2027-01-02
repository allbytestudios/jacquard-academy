// The course matrix, for the front page and the page /matrix/. The titles are in course/books.json, which the lessons use too.

import titles from "../../course/books.json" with { type: "json" };

/** A class by its number: what it covers, the numbers of the classes it builds on, and how to test what it teaches. */
type Plan = Record<number, [about: string, buildsOn: number[], test: string]>;
type Classes = Record<number, [title: string, about: string, buildsOn: number[], test: string]>;

/** The classes that are open. Each has its book in course/. Every other class isn't built yet. */
export const state: Record<number, "built"> = { 101: "built", 201: "built", 208: "built" };

/** A proposed order for taking the classes: each comes after the ones it builds on. */
export const order: number[] = [101, 201, 208, 218, 103, 202, 212, 308, 104, 204, 206, 214, 203, 304, 314, 306, 301, 205, 318, 316, 210, 315, 207, 305, 302, 303, 320, 310, 401, 307, 405, 418, 408, 317, 404, 417, 407, 311, 410, 420, 406, 402];

const plan: [hue: number, name: string, about: string, classes: Plan][] = [
[20,'Software Engineering','Writing code, and organizing it into parts that make sense.',{
101:['Values, loops, functions, types, objects, testing and debugging, through small games.',[],'Unit tests: give a function inputs, compare the result with its spec, and include the edge cases.'],
201:['Choosing which objects should exist, what each one hides, and how to test it from the outside.',[101],'Unit tests on an object, only through its public methods. If the inside changes and the behavior doesn’t, every test still passes.'],
301:['Breaking big problems down, dividing a system into parts, and testing it as a whole.',[201,203],'Integration tests: real modules working together across a border, with stand-ins for whatever lies beyond it.'],
311:['Parsers, transpilers and compilers, comparing how languages differ at each stage.',[201,205],'Small programs with known output, run through each stage and then through the whole compiler.'],
401:['Dividing a product into services: which should exist, who owns which data, how they talk, and planning for load and threats.',[301,304,306],'Black boxes inside larger black boxes, each with tests shaped by its spec: a service, services together, then the entire system, with automated QA and smoke tests.']}],
[60,'Algorithms and math','Solving problems with less work, and showing that the answer is right.',{
202:['Lists, trees, maps and graphs, searching and sorting, and how a program slows down as data grows.',[201],'Compare a fast version with a simple one you trust, on many random inputs, and measure how time grows.'],
212:['Logic, counting, chance and vectors, used in programs.',[101],'Check a formula against small cases counted by hand, and against simulations.'],
302:['Known methods for new problems, such as divide and conquer, greedy choices and dynamic programming.',[202,212],'Prove why it works, then compare it with trying every answer on small inputs.'],
402:['What computers can’t solve, and what takes too long to solve.',[302],'With proofs: here, no number of tests is enough.']}],
[100,'Release Engineering','Keeping track of every change, and getting it safely to users.',{
103:['History, branches, merging, releases and reviews, and keeping secrets out: the ideas first, then Git, the industry standard.',[101],'Practice on a repository you can break, and let history find the change that broke a test.'],
203:['Continuous integration and delivery: building, testing and releasing every change automatically, with checks for unsafe packages.',[103],'Run every test on every change, and break something on purpose to see that the pipeline stops it.'],
303:['Feature flags, gradual releases, logs, metrics and alerts, and handling outages.',[203],'Smoke tests after each release, checks that keep running in production, and rehearsed outages.']}],
[140,'Infrastructure','The machines and cloud services that software runs on, and what they cost.',{
210:['Linux basics, Docker images and containers, registries, and machine images with Packer.',[103],'Build the image from nothing, start it, and check that it answers.'],
310:['Identity and permissions, servers, storage, private networks and peering, and functions: each idea first, then in AWS, with Azure and Google Cloud beside it.',[210,204,315],'Check that what should be allowed works, and that what should be refused is refused.'],
320:['Describing servers and services in files with Terraform: plans, state, modules, and changes made by hand.',[210,203],'Read the plan before applying it, check the files against rules, and build a temporary copy to test.'],
410:['Kubernetes, several regions, recovering from disasters, and tools that help other teams ship.',[320,310,303],'Turn off a server or a region on purpose, and restore a backup to prove that it works.'],
420:['Tagging, tracking and analyzing what the cloud costs, forecasts, budgets and cutting waste. Also called FinOps.',[310],'Compare forecasts with the real bill, and add an untagged resource to see that it’s caught.']}],
[180,'Systems','What happens beneath your program: memory, operating systems and networks.',{
205:['Bits, addresses and pointers, enough C to use memory directly, buffer overflows, and assembly to read.',[201],'Unit tests together with tools that catch reading or writing outside your memory.'],
305:['Processes, threads, race conditions, mutexes, deadlock, files, permissions and virtual memory.',[205],'Run the same test under many different timings, and with too little memory or disk.'],
315:['Packets, addresses, TCP and HTTP, encryption (TLS), and the path between two computers: firewalls, VPNs, proxies and load balancers.',[205],'Lose, delay and reorder packets on purpose, and check what still arrives.'],
405:['One computer doing many things at once: kinds of locks, atomics, parallel work, profiling, caches and WebAssembly.',[305],'Repeat with many threads, use tools that detect races, and measure before and after.']}],
[220,'Web Development','Pages, apps and the servers behind them.',{
104:['HTML, CSS, JavaScript on a page, and putting it online.',[101],'Check the page by keyboard, with a screen reader, on several screen sizes and in several browsers.'],
204:['Client and server, waiting for data, CORS, cross-site scripting, and a single-page app: first by hand, then with React.',[104,201],'Use the app as a person would, in an automated browser, with a stand-in for the server that can be slow or fail.'],
214:['Designing for real people, accessibility, prototypes, and testing with users.',[104],'Watch real people try a task, without helping them.'],
304:['API design, authentication and authorization: sessions, bearer tokens, OAuth and passkeys. The final project: break into an app, then repair it.',[204,206],'Send real requests to the server and check each response, including the ones it must refuse.'],
314:['React, Vue, Angular and Svelte side by side: components, state, routing, server rendering, bundling and minified code.',[204],'Test a component by what a person sees and does, not by its inner state.'],
404:['Many computers working as one system: edge nodes, caching, load balancing, queues, copies of data, failures and agreement.',[304,315,306,316],'Cut connections and stop computers on purpose, then check that the data still agrees.']}],
[260,'Persistence','Keeping data after a program stops: databases, files, blobs and caches.',{
206:['Tables, keys, relations and SQL, saving data from a program, and preventing SQL injection.',[201],'Use a real database, filled with known data and thrown away after each test, instead of a stand-in.'],
306:['Normalization, transactions, locks, setting up indexes, reading query plans, and migrations.',[206],'Try to store data that breaks the rules, run transactions at the same time, and rehearse a migration on a copy.'],
316:['Document, key-value and graph databases, files and blob stores such as S3, caches such as Redis, vector indexes, and how to choose.',[206],'Run the same tests against the real store and its stand-in, and check what happens when a cache is empty or stale.'],
406:['B-trees, recovery logs, joins, and how different databases store data on disk.',[306,305],'Stop the program halfway through a write, start it again, and check that nothing is lost.']}],
[300,'Game Development','Designing and programming games, and the engines that run them.',{
208:['The game loop, input, scenes, collisions, animation and sound, with Lasse Engine.',[201],'Keep the rules apart from the drawing, so that they can be tested without a screen, then replay recorded input.'],
218:['Rules, goals, levels and difficulty, and learning from watching people play.',[101],'Playtests: watch people play, and change one thing at a time.'],
308:['Dialogue, inventory, quests, combat, saving, and balancing the numbers.',[208,218],'Let the computer play thousands of fights to check the balance, and load saves from older versions.'],
318:['Cameras, shaders, particles, physics and finding a path: drawing and moving things with math.',[208,212],'Compare pictures with approved ones, and check that a simulation gives the same result every time.'],
408:['Building a small engine: nodes, collision, drawing, assets, WebAssembly and an editor.',[308,318,405],'Run small sample games on every change, and compare their behavior, pictures and speed.'],
418:['Keeping players in step, hiding delay, and preventing cheating.',[308,315],'Play with simulated delay and lost messages, and with a client that cheats.']}],
[340,'Data and AI','Answering questions with data, and programs that learn from it.',{
207:['Collecting and cleaning data, notebooks and charts, comparing groups, and how charts mislead.',[101,212],'Check the data before trusting it, and run the analysis on made-up data whose answer you know.'],
307:['Predicting and sorting, training and test data, overfitting, and measuring how good a model is.',[207,202],'Measure on data the model has never seen, and compare it with a simple guess.'],
317:['Pipelines, warehouses and streams, and checking the quality of data.',[207,206,203],'Check counts, ranges and missing values at every step, and run a pipeline twice to see that nothing doubles.'],
407:['Neural networks and how they learn, embeddings, transformers, and building a tiny language model.',[307,212],'Check that the network can learn a tiny set by heart, then measure it on data it has never seen.'],
417:['Building with language models: context, tools and MCP, agents, search over your own data (RAG), evals, cost and prompt injection.',[304,307,316],'Evals: a fixed set of questions with graded answers, run on every change, with search measured separately.']}]];

/** The color of a subject (a hue), its name, what it is about, and its classes. */
export const subjects = plan.map(([hue, name, about, classes]): [hue: number, name: string, about: string, classes: Classes] =>
  [hue, name, about, Object.fromEntries(Object.entries(classes).map(([number, rest]) => [number, [(titles as Record<string, string>)[number]!, ...rest]]))]);

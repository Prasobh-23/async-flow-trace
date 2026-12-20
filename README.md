# async-flow-trace

`async-flow-trace` is a command-line tool for viewing how asynchronous operations in a Node.js process trigger one another. It uses Node.js `async_hooks` and prints the relationships as a tree when the process exits.

The tool runs your application with a preload hook, so you do not need to change your application code.

## Installation

Install the package globally to use the `aft` command:

```bash
npm install -g async-flow-trace
```

The longer command name `async-flow-trace` is also available.

## Usage

Run a Node.js application and print the trace in the same terminal:

```bash
aft async -- node app.js
```

By default, the tree is printed when the application exits. For a long-running app, use live mode to write each completed callback as it happens:

```bash
aft async --live -o /tmp/aft-trace.log -- node app.js
```

Follow the trace from another terminal:

```bash
tail -f /tmp/aft-trace.log
```

Live entries show callback execution time and the callback name when Node.js exposes it. Otherwise, they show where the async resource was scheduled. Tree entries distinguish callback execution time from the resource's lifetime. The slow marker applies to callback execution time.

Write the trace to a file instead, so application output stays in the terminal:

```bash
aft async -o trace.log -- node app.js
```

In another terminal, from the directory where you ran the command, follow the trace as it is written when the app exits:

```bash
tail -f trace.log
```

Set the duration threshold for the slow-operation marker (default: 50 ms):

```bash
aft async --min=100 -- node app.js
```

Each async resource also includes a source location when Node.js provides one. This points to the file and line where the resource was created. Capturing locations adds overhead, so use tracing for development and debugging.

You can also trace an npm script:

```bash
aft async -- npm run start:dev
```

For an uninstalled package, use `npx`:

```bash
npx async-flow-trace async -- node app.js
```

## Example output

```text
Async Tree:

Timeout (114ms) [slow]
  PROMISE (3ms)
    PROMISE (2ms)
```

## What it shows

The tracer records asynchronous resources and their parent-child relationships. For example, it can show promises created during a timer callback as descendants of that timer.

The duration shown is an approximate time associated with each resource's async lifecycle. It is useful as context when reading the tree, but it is not a reliable application performance profile.

## Memory mode

Sample heap and process memory while an application runs:

```bash
aft memory -o memory.log -- node app.js
```

The log includes heap usage, allocated heap size, and resident memory (RSS). Change the sampling interval with `--interval` in milliseconds (default: 1000):

```bash
aft memory --interval=500 -- node app.js
```

Save a heap snapshot when the application exits. With no path, the CLI creates a unique folder under the operating system's temporary directory and prints the snapshot path:

```bash
aft memory --snapshot -- node app.js
```

To choose a path yourself:

```bash
aft memory --snapshot=heap.heapsnapshot -- node app.js
```

To capture snapshots periodically as well as at exit, set `--snapshot-interval` in milliseconds:

```bash
aft memory --snapshot --snapshot-interval=30000 -- node app.js
```

Periodic snapshots are named `heap-1.heapsnapshot`, `heap-2.heapsnapshot`, and so on; the final snapshot is `heap.heapsnapshot`. Open them in Chrome DevTools under **Memory** to inspect objects and compare what grew. Snapshot creation can briefly pause the application and use substantial disk space. A snapshot shows what is retained at that moment; it does not identify the exact line that allocated each object.

## Notes

- Intended for development and debugging.
- Tracing adds overhead and can produce large output for applications that create many asynchronous resources.

## License

MIT

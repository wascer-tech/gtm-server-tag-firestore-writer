# Firestore Writer Wascer

A Google Tag Manager **server** tag that writes data straight into Google
Firestore from your server container. Use it to persist events, build audience
documents, or keep state that later requests read back.

Built by [Wascer](https://wascer.com) for the server containers we host, and free
for anyone to use.

## What the template does

1. Writes one document per call into the collection you choose.
2. Optionally saves the whole incoming event data.
3. Merges into an existing document instead of overwriting it, when you ask for it.
4. Can stamp the document with a write timestamp.
5. Can skip nil values so empty fields do not overwrite good data.
6. Adds arbitrary key/value pairs through the **Custom Data** table.

## Installation

1. In your **server** container, open **Templates**, then **Tag Templates**,
   then **New**.
2. Open the three dot menu and choose **Import**.
3. Pick `template.tpl` from this repository and save.
4. Create a tag from the template, fill in the fields below, and attach a trigger.

## Fields

| Field | What it does |
|---|---|
| Collection | Where the document is saved. Accepts the path of a subcollection. |
| Document ID | Empty creates a new document on every event. |
| Save the event data | Copies every key of the event to the document. |
| Keep the fields the document already has | Adds to the document instead of replacing it. |
| Save the time | Writes the current time, in milliseconds, in `timestamp`. |
| Leave out empty fields of the table | Skips the rows whose variable returns undefined or null. |
| Fields | Your own fields. Use a dot to write inside an object, for example `customer.email`. They win over the event data. |
| Console | When the tag writes to the log. |

## Tests

```
node test/run.js
```

## Requirements

A Google Tag Manager **server** container.
Templates published by Wascer are tested against the container images we host.

## Support

Open an issue in this repository, or reach the team at
[wascer.com](https://wascer.com). If you host your server container with Wascer,
support is included in your plan.

## License

Apache License 2.0. See [LICENSE](LICENSE).

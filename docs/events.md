# Events and goals

An event records something a visitor does, such as signing up.

## Send an event

With the script tag on the page, call `peekaboo` from your own code:

```js
peekaboo('signup');
peekaboo('signup', { plan: 'pro', seats: 3 });
```

With the [SDK](../packages/sdk/README.md), call `track` in the same way.

An event can have up to 10 properties, each a string, number or boolean. Do not send personal data such as names or emails.

## Send events early

The script is deferred. If you call `peekaboo` while the page is still loading, put this above the tag; it keeps early calls until the script is ready:

```html
<script>
  window.peekaboo =
    window.peekaboo ||
    function () {
      (peekaboo.q = peekaboo.q || []).push(arguments);
    };
</script>
```

## Mark a goal

A goal is an event you count as a success. In the site's settings, enter the event's name under **Goals**. Goals are marked on the Events page.

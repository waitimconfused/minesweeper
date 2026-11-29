/**
 * File from MDN Docs
 * @link https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
**/

async function putInCache(request, response) {
	let cache = await caches.open("v1");
	await cache.put(request, response);
};

async function cacheFirst({ request, fallbackUrl }) {
	try {
		if (!navigator.onLine) throw new Error(); // Force it to use cache
		let responseFromNetwork = await fetch(request);
		// If the network request succeeded, clone the response:
		// - put one copy in the cache, for the next time
		// - return the original to the app
		// Cloning is needed because a response can only be consumed once.
		putInCache(request, responseFromNetwork.clone());
		return responseFromNetwork;
	} catch (error) {
		// If the network request failed,
		// get the fallback response from the cache.
		let  fallbackResponse = await caches.match(fallbackUrl);
		if (fallbackResponse) fallbackResponse;
		// When even the fallback response is not available,
		// there is nothing we can do, but we must always
		// return a Response object.
		return new Response("Network error happened", {
			status: 408,
			headers: { "Content-Type": "text/plain" },
		});
	}
};

self.addEventListener("fetch", (event) => {
	event.respondWith(
		cacheFirst({
			request: event.request,
			fallbackUrl: "/fallback.html",
		}),
	);
});
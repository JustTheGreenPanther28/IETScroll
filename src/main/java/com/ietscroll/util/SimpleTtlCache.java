package com.ietscroll.util;

import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Lightweight thread-safe in-memory TTL cache for hot read endpoints.
 */
public class SimpleTtlCache<K, V> {

	private record Entry<V>(V value, long expiresAtMs) {}

	private final long ttlMs;
	private final ConcurrentHashMap<K, Entry<V>> store = new ConcurrentHashMap<>();

	public SimpleTtlCache(long ttlMs) {
		this.ttlMs = ttlMs;
	}

	public V getOrCompute(K key, Supplier<V> loader) {
		long now = System.currentTimeMillis();
		Entry<V> existing = store.get(key);
		if (existing != null && now < existing.expiresAtMs()) {
			return existing.value();
		}
		V computed = loader.get();
		store.put(key, new Entry<>(computed, System.currentTimeMillis() + ttlMs));
		return computed;
	}

	public void invalidate(K key) {
		store.remove(key);
	}

	public void clear() {
		store.clear();
	}
}

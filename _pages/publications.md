---
layout: page
permalink: /publications/
title: Publications
description: Journal, and conference
nav: true
nav_order: 20
---


<div
  class="publications-page"
  data-publications-pagination
  data-per-page="5"
>
  <form class="publication-search-form" data-publication-search-form role="search" aria-label="Search publications">
    <div class="publication-search-field">
      <label for="publication-search-field">Search in</label>
      <select id="publication-search-field" data-publication-search-field>
        <option value="all">All fields</option>
        <option value="title">Title</option>
        <option value="author">Author</option>
        <option value="venue">Journal / Conference</option>
        <option value="year">Year</option>
      </select>
    </div>
    <div class="publication-search-query">
      <label for="publication-search-query">Search publications</label>
      <input id="publication-search-query" data-publication-search-input type="search" placeholder="Title, author, venue, year..." autocomplete="off">
    </div>
    <button type="button" data-publication-search-clear class="publication-search-clear" disabled>Clear</button>
  </form>
  <p class="publication-search-summary" data-publication-search-summary role="status" aria-live="polite" hidden></p>
  <p class="publication-search-empty" data-publication-search-empty hidden>No publications match your search. Try another keyword.</p>

  <section class="publication-section under-review-section">
    <h2>Under Review</h2>
    <div class="publications pub-numbered under-review-pubs">
      {% bibliography --query @article[status=review] %}
    </div>
  </section>

  <section class="publication-section journal-section" data-publication-section data-publication-prefix="J">
    <h2>Journal</h2>
    <div class="publications pub-numbered journal-pubs">
      {% bibliography --query @article[status!=review] %}
    </div>
    <nav class="publications-pagination" data-publications-pagination-nav aria-label="Journal pagination" hidden></nav>
  </section>

  <section class="publication-section conference-section" data-publication-section data-publication-prefix="C">
    <h2>Conference</h2>
    <div class="publications pub-numbered conference-pubs">
      {% bibliography --template bib_conference --query @inproceedings %}
    </div>
    <nav class="publications-pagination" data-publications-pagination-nav aria-label="Conference pagination" hidden></nav>
  </section>

  <nav class="publications-pagination publication-search-pagination" data-publication-search-nav aria-label="Search results pagination" hidden></nav>
</div>

<link rel="stylesheet" href="{{ '/assets/css/publications-pagination.css' | relative_url }}">
<link rel="stylesheet" href="{{ '/assets/css/publications-search.css' | relative_url }}">
<script src="{{ '/assets/js/publications-pagination.js' | relative_url }}"></script>
<script src="{{ '/assets/js/pagination-stability.js' | relative_url }}"></script>
<script src="{{ '/assets/js/publication-card-links.js' | relative_url }}"></script>


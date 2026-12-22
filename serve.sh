#!/bin/sh
# Local preview with Jekyll (same build GitHub Pages runs). Open http://localhost:4000
cd "$(dirname "$0")"
export PATH=/opt/homebrew/opt/ruby@3.4/bin:$PATH LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
bundle exec jekyll serve --livereload

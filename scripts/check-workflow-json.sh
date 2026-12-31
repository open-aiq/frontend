#!/usr/bin/env bash
#
# check-workflow-json.sh — fail when a workflow sends JSON that jq didn't
# build. A quote or newline in a hand-pasted value can corrupt the request;
# `jq --arg` escapes every value. The one pattern to use:
#
#   jq -n --arg sha "$GITHUB_SHA" '{client_payload: {sha: $sha}}' |
#     gh api "repos/$OWNER/docs/dispatches" --input -
#
# It reads .github/workflows/ and the release scripts those workflows run,
# and refuses `gh api` with --field, --raw-field, -f or -F, `gh api --input`
# that isn't fed by jq, and `curl --data` with an inline body (a file,
# --data @body.json, is fine). Reading a response with --jq is fine too.
#
# usage: scripts/check-workflow-json.sh [file...]
#
# Shared by every Open AIQ repository; keep the copies identical. The
# original and its test (test-check-workflow-json.sh) are in open-aiq/.github.
set -euo pipefail

if [ "$#" -eq 0 ]; then
	cd "$(dirname "$0")/.."
	for file in .github/workflows/*.yml .github/workflows/*.yaml \
		scripts/cd.sh scripts/release.config.sh; do
		[ -f "$file" ] && set -- "$@" "$file"
	done
fi
[ "$#" -gt 0 ] || { echo "error: no workflows to check" >&2; exit 2; }

awk '
function report(why) {
	printf "%s:%d: %s\n", file, start, why
	bad = 1
}
# Check one whole command line, with its continued lines joined.
function check(text,    count, parts, i, part, before) {
	gsub(/\047[^\047]*\047/, "QUOTED", text) # a jq filter may hold | or ;
	gsub(/&&|\|\||;/, "\n", text)
	gsub(/\|/, "\n|", text)
	count = split(text, parts, "\n")
	before = ""
	for (i = 1; i <= count; i++) {
		part = parts[i]
		if (part ~ /gh api /) {
			if (part ~ /[ \t](-[fF]|--field|--raw-field)/)
				report("gh api builds JSON from fields; use jq -n ... | gh api ... --input -")
			if (part ~ /[ \t]--input/ &&
				(part !~ /[ \t]--input[ =]-([ \t)"]|$)/ || part ~ /<</ ||
				part !~ /^\|/ || before !~ /(^|[ \t(|])jq /))
				report("gh api --input must read from jq: jq -n ... | gh api ... --input -")
		}
		if (part ~ /(^|[ \t(|])curl / &&
			part ~ /[ \t](-[sSfLkiv]*d|--data|--data-raw|--data-binary|--data-ascii|--json)[ =]*["]?[^ ="@a-z-]/)
			report("curl sends an inline body; build it with jq and send --data @file")
		before = part
	}
}
function flush() {
	if (line != "") check(line)
	line = ""
}
FNR == 1 { flush(); file = FILENAME; folded = 0 }
{
	text = $0
	match(text, /^[ \t]*/)
	indent = RLENGTH
	# "run: >" folds the lines under it into one command.
	if (folded && text !~ /^[ \t]*$/ && indent <= fold_indent) { flush(); folded = 0 }
	if (text ~ /^[ \t]*#/) next
	if (text ~ /run:[ \t]*>[-+0-9]*[ \t]*$/) {
		flush(); folded = 1; fold_indent = indent; next
	}
	if (line == "") start = FNR
	more = text ~ /(\\|\|)[ \t]*$/
	sub(/\\[ \t]*$/, "", text)
	line = line " " text
	if (!more && !folded) flush()
}
END { flush(); exit bad }
' "$@" || {
	echo "error: build JSON request bodies with jq (see $0)" >&2
	exit 1
}
echo "Every request body in $# files is built with jq."

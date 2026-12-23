# Takes the numbers so far from the `graph` branch, draws the graph again, and replaces the branch's one commit.
# If anything fails before the push, the branch stays as it was. $1: an empty folder to work in.
set -eu
mkdir -p "$1"
git fetch -q --depth 1 origin graph
before=$(git rev-parse FETCH_HEAD)
git show "$before:growth.json" > "$1/growth.json"
node try/graph.mjs "$1"
for file in growth.json growth.svg growth-dark.svg; do
  printf '100644 blob %s\t%s\n' "$(git hash-object -w "$1/$file")" "$file"
done > "$1/tree"
tree=$(git mktree < "$1/tree")
commit=$(git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit-tree "$tree" -m "The graph, drawn every hour by .github/workflows/graph.yml")
git push -q --force-with-lease="graph:$before" origin "$commit:refs/heads/graph"

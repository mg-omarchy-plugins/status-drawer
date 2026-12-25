#!/bin/bash

# Prints the switches that are on, one a line: its id, and for some a tab and a
# detail. With "quick", leaves out the two that need sudo to look up.

on() { printf '%s\t%s\n' "$1" "${2:-}"; }

omarchy-capture-screenrecording --status &>/dev/null && on recording
[[ $(omarchy-shell notifications isDnd 2>/dev/null) == "on" ]] && on silenced
[[ -f $HOME/.local/state/omarchy/indicators/stay-awake ]] && on awake
omarchy-toggle-nightlight --status 2>/dev/null | jq -e '.enabled == true' &>/dev/null && on nightlight

reminder=$(omarchy-reminder show --json 2>/dev/null | jq -r 'select(.count > 0) | .tooltip // "" | gsub("[\n\t]+"; ", ")' 2>/dev/null) &&
  [[ -n $reminder ]] && on reminder "$reminder"

remote="${OMARCHY_PATH:-/usr/share/omarchy}/shell/plugins/services/remote-session/probe.sh"
if [[ -f $remote ]]; then
  sessions=$(bash "$remote" 2>/dev/null)
  [[ -n $sessions ]] && on remote "$(awk '$2 != "" && !seen[$2]++ { printf "%s%s", sep, $2; sep = ", " }' <<<"$sessions")"
fi

if [[ ${1:-} != "quick" ]]; then
  omarchy-sudo-passwordless --active &>/dev/null && on sudo
  omarchy-setup-security-passwordless-login --active &>/dev/null && on login
fi

exit 0

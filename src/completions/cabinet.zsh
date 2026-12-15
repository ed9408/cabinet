#compdef cabinet
# cabinet: autocompletado para zsh
_cabinet() {
  local -a candidates
  local out line
  out=$(cabinet __complete "${(@)words[2,CURRENT-1]}" "@${words[CURRENT]}" 2>/dev/null) || return 1
  if [[ $out == ":files" ]]; then
    _files
    return
  fi
  for line in "${(@f)out}"; do
    [[ -z $line ]] && continue
    if [[ $line == *$'\t'* ]]; then
      candidates+=("${line%%$'\t'*}:${line#*$'\t'}")
    else
      candidates+=("$line")
    fi
  done
  (( ${#candidates} )) && _describe -t values cabinet candidates
}
if [ "$funcstack[1]" = "_cabinet" ]; then
  _cabinet "$@"
else
  compdef _cabinet cabinet
fi

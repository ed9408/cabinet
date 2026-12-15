# cabinet: autocompletado para bash (compatible con bash 3.2)
_cabinet_complete() {
  local cur="${COMP_WORDS[COMP_CWORD]}"
  # Copiar las palabras anteriores ANTES de cambiar IFS: en bash 3.2, con un IFS distinto del normal,
  # "${COMP_WORDS[@]:1:n}" junta todas las palabras en una sola.
  local -a prev=("${COMP_WORDS[@]:1:COMP_CWORD-1}")
  local IFS=$'\n'
  local out line
  out=$(cabinet __complete "${prev[@]}" "@$cur" 2>/dev/null) || return 0
  COMPREPLY=()
  if [ "$out" = ":files" ]; then
    COMPREPLY=($(compgen -f -- "$cur"))
    return 0
  fi
  for line in $out; do COMPREPLY+=("${line%%$'\t'*}"); done
}
complete -F _cabinet_complete cabinet

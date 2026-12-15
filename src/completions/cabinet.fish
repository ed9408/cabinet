# cabinet: autocompletado para fish
function __cabinet_complete
    set -l tokens (commandline -opc)
    set -e tokens[1]
    set -l out (cabinet __complete $tokens "@"(commandline -ct) 2>/dev/null)
    if test "$out[1]" = ":files"
        __fish_complete_path (commandline -ct)
    else
        printf '%s\n' $out
    end
end
complete -c cabinet -f -a '(__cabinet_complete)'

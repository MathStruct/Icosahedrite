# Runs the examples of a note that belong together (engine/src/lib/transformers/examples.ts).
#
#   julia run.jl DIR
#
# DIR holds 1.jl, 2.jl, …: run in this order, in one module. For each n this writes n.out, what it
# printed, and n.svg or n.txt, its last value unless that is `nothing`; or n.err, and stops there.
# Only what comes with Julia is used.
# As at Julia's prompt: a loop at the top may set the variables outside it.
function softscope(ex)
    ex isa Expr || return ex
    ex.head === :toplevel && return Expr(:toplevel, map(softscope, ex.args)...)
    ex.head in (:meta, :import, :using, :export, :public, :module, :error, :incomplete, :thunk) && return ex
    return Expr(:block, Expr(:softscope, true), ex)
end

let dir = abspath(ARGS[1])
    sandbox = Module(:Example)
    Core.eval(sandbox, :(using Base; eval(x) = Core.eval($sandbox, x)))
    Core.eval(sandbox, :(include(path) = Base.include($sandbox, path)))
    n = 1
    while isfile(joinpath(dir, "$n.jl"))
        file(kind) = joinpath(dir, "$n.$kind")
        code = read(file("jl"), String)
        value, failure = open(file("out"), "w") do out
            redirect_stdio(stdout = out, stderr = out) do
                try
                    # (`include` looks beside the file that is running: here, where Julia was started)
                    task_local_storage(:SOURCE_PATH, joinpath(pwd(), "example")) do
                        (Base.invokelatest(include_string, softscope, sandbox, code, "example"), nothing)
                    end
                catch error
                    # what went wrong inside `include_string` is wrapped once more
                    (nothing, error isa LoadError ? error.error : error)
                end
            end
        end
        if failure === nothing && value !== nothing
            try
                svg = Base.invokelatest(showable, MIME("image/svg+xml"), value)
                open(file(svg ? "svg" : "txt"), "w") do io
                    context = IOContext(io, :limit => true, :displaysize => (24, 88), :module => sandbox)
                    mime = svg ? MIME("image/svg+xml") : MIME("text/plain")
                    Base.invokelatest(show, context, mime, value)
                end
            catch error
                failure = error
            end
        end
        if failure !== nothing
            open(io -> Base.invokelatest(showerror, io, failure), file("err"), "w")
            break
        end
        n += 1
    end
end

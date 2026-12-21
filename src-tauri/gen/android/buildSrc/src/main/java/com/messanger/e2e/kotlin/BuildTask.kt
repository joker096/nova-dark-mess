import java.io.File
import org.apache.tools.ant.taskdefs.condition.Os
import org.gradle.api.DefaultTask
import org.gradle.api.GradleException
import org.gradle.api.logging.LogLevel
import org.gradle.api.tasks.Input
import org.gradle.api.tasks.TaskAction
import javax.inject.Inject
import org.gradle.process.ExecOperations

abstract class BuildTask : DefaultTask() {
    @get:Inject
    abstract val execOperations: ExecOperations

    @Input
    var rootDirRel: String? = null
    @Input
    var projectDir: String? = null
    @Input
    var target: String? = null
    @Input
    var release: Boolean? = null

    @TaskAction
    fun assemble() {
        runTauriCli()
    }

    private fun runTauriCli() {
        val rootDirRel = rootDirRel ?: throw GradleException("rootDirRel cannot be null")
        val target = target ?: throw GradleException("target cannot be null")
        val release = release ?: throw GradleException("release cannot be null")
        val npmArgs = mutableListOf("run", "--", "tauri", "android", "android-studio-script")

        if (logger.isEnabled(LogLevel.DEBUG)) {
            npmArgs.add("-vv")
        } else if (logger.isEnabled(LogLevel.INFO)) {
            npmArgs.add("-v")
        }
        if (release) {
            npmArgs.add("--release")
        }
        npmArgs.addAll(listOf("--target", target))

        execOperations.exec {
            workingDir(File(projectDir, rootDirRel))
            if (Os.isFamily(Os.FAMILY_WINDOWS)) {
                // npm is a .cmd shim on Windows; Java ProcessBuilder cannot execute it directly.
                // Run it through cmd.exe instead of trying npm.exe/npm.cmd/npm.bat fallbacks.
                executable("cmd.exe")
                args(listOf("/d", "/c", "npm") + npmArgs)
            } else {
                executable("npm")
                args(npmArgs)
            }
        }.assertNormalExitValue()
    }
}
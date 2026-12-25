import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../theme/theme.dart';

/// Where a step stands.
enum IStepStatus { wait, process, finish, error }

/// `standard` is the `default` of the contract, with a 32 icon; `small` has a 24 one.
enum IStepsSize { standard, small }

/// One step of a process.
class IStep {
  const IStep({required this.title, this.subTitle, this.description, this.status});

  final String title;
  final String? subTitle;
  final String? description;

  /// Null follows from the current step.
  final IStepStatus? status;
}

/// The steps of a process, with the finished, current and coming ones told apart. Side by side, or under each other where there is no room.
///
/// Contract: packages/contracts/components/steps.md
class ISteps extends StatelessWidget {
  const ISteps({super.key, required this.items, this.current = 0, this.size = IStepsSize.standard, this.status = IStepStatus.process});

  final List<IStep> items;

  /// The zero based step being worked on.
  final int current;
  final IStepsSize size;

  /// The status of the current step.
  final IStepStatus status;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final scaler = MediaQuery.textScalerOf(context);
    final side = scaler.scale(size == IStepsSize.small ? 24 : 32).clamp(0, 56).toDouble();
    IStepStatus stateOf(int i) => items[i].status ?? (i < current ? IStepStatus.finish : (i == current ? status : IStepStatus.wait));

    Widget icon(int i) {
      final state = stateOf(i);
      final (Color fill, Color edge, Color ink) = switch (state) {
        IStepStatus.wait => (colors.surface, colors.borderStrong, colors.inkMuted),
        IStepStatus.process => (colors.primary, colors.primary, colors.onPrimary),
        IStepStatus.finish => (colors.surface, colors.primary, colors.primaryInk),
        IStepStatus.error => (colors.surface, colors.danger, colors.dangerInk),
      };
      return Container(
        width: side,
        height: side,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: fill,
          shape: BoxShape.circle,
          border: Border.all(color: edge),
        ),
        child: switch (state) {
          IStepStatus.finish => IIcon(IspaIcons.check, size: side / 2, color: ink),
          IStepStatus.error => IIcon(IspaIcons.close, size: side / 2, color: ink),
          _ => FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              '${i + 1}',
              style: theme.text(size == IStepsSize.small ? 12 : 15, weight: FontWeight.w600, color: ink, tabular: true),
            ),
          ),
        },
      );
    }

    Widget title(int i) {
      final state = stateOf(i);
      return Text.rich(
        TextSpan(
          text: items[i].title,
          children: [
            if (items[i].subTitle != null)
              TextSpan(
                text: '  ${items[i].subTitle}',
                style: theme.text(13, color: colors.inkMuted),
              ),
          ],
        ),
        style: theme.text(
          15,
          weight: state == IStepStatus.process ? FontWeight.w600 : FontWeight.w400,
          color: switch (state) {
            IStepStatus.wait => colors.inkMuted,
            IStepStatus.error => colors.dangerInk,
            _ => colors.ink,
          },
          height: 1.4,
        ),
      );
    }

    Widget? description(int i) =>
        items[i].description == null ? null : Text(items[i].description!, style: theme.text(13, color: colors.inkMuted, height: 1.4));

    Color line(int i) => stateOf(i) == IStepStatus.finish ? colors.primary : colors.border;

    // One stop for each step: its number or how it ended, then its texts.
    Widget step(int i, Widget child) {
      final state = stateOf(i);
      return Semantics(
        container: true,
        selected: i == current && (state == IStepStatus.process || state == IStepStatus.error) ? true : null,
        label: [
          switch (state) {
            IStepStatus.finish => texts('ispa.steps.finish', 'Completed'),
            IStepStatus.error => texts('ispa.steps.error', 'Error'),
            _ => '${i + 1}',
          },
          items[i].title,
          ?items[i].subTitle,
          ?items[i].description,
        ].join(', '),
        child: ExcludeSemantics(child: child),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final last = items.length - 1;
        if (constraints.maxWidth < scaler.scale(448)) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i <= last; i++)
                step(
                  i,
                  Stack(
                    children: [
                      if (i < last)
                        PositionedDirectional(
                          start: side / 2 - 0.5,
                          top: side + 4,
                          bottom: 4,
                          child: SizedBox(width: 1, child: ColoredBox(color: line(i))),
                        ),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: 10,
                        children: [
                          icon(i),
                          Expanded(
                            child: Padding(
                              padding: EdgeInsets.only(bottom: i < last ? 16 : 0),
                              child: ConstrainedBox(
                                constraints: BoxConstraints(minHeight: side),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [title(i), ?description(i)],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
            ],
          );
        }
        // The icon and title of a step stand on one line, with the connector in the room that is left.
        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i <= last; i++)
              Expanded(
                child: step(
                  i,
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        spacing: 8,
                        children: [
                          icon(i),
                          Flexible(flex: 3, child: title(i)),
                          if (i < last)
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsetsDirectional.only(end: 8),
                                child: SizedBox(height: 1, child: ColoredBox(color: line(i))),
                              ),
                            ),
                        ],
                      ),
                      if (description(i) != null)
                        Padding(
                          padding: EdgeInsetsDirectional.only(start: side + 8, end: 8),
                          child: description(i),
                        ),
                    ],
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

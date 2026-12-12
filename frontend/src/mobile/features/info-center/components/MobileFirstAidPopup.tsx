import doIcon from '../../../../assets/info-center/care-do.svg';
import dontIcon from '../../../../assets/info-center/care-dont.svg';
import type { FirstAidContent } from '../../../../types/infoCenter';
import { MobileCareAdvice, MobileCareSteps } from './MobileCareSection';
import { MobileInfoPopup } from './MobileInfoPopup';

interface MobileFirstAidPopupProps {
  content: FirstAidContent;
  onClose: () => void;
}

/**
 * First-aid popup over the Information Center (Figma 2554:10478 wounded, 10689 burns, 10731 fracture,
 * 10773 CPR, 10815 choking): pictured steps, then DO's and DON'Ts, in one scrolling column.
 */
export function MobileFirstAidPopup({ content, onClose }: MobileFirstAidPopupProps) {
  return (
    <MobileInfoPopup title={content.title} onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-5 pt-3 pb-8">
        <MobileCareSteps steps={content.steps} images={content.stepImages} />
        <MobileCareAdvice title="DO’s" icon={doIcon} items={content.dos} />
        <MobileCareAdvice title="DON’Ts" icon={dontIcon} items={content.donts} boldLabels={false} />
      </div>
    </MobileInfoPopup>
  );
}

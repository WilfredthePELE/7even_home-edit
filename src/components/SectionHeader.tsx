/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface SectionHeaderProps {
  title: string;
}

export default function SectionHeader({ title }: SectionHeaderProps) {
  return (
    <div className="flex justify-between items-center mb-8">
      <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#222222]">{title}</h2>
    </div>
  );
}
